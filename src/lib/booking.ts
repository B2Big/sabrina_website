/**
 * Fonctions serveur de booking : verrou temporaire de créneau et vérification
 * de disponibilité au moment de finaliser une réservation.
 */

import { prisma } from '@/lib/db-services';

/** Durée de validité d'un verrou temporaire de créneau (minutes) */
export const HOLD_MINUTES = 15;

/** Durée de validité d'une réservation Stripe en attente de paiement (minutes) */
export const PENDING_PAYMENT_TTL_MINUTES = 30;

// Statuts de réservation qui occupent un créneau
const BLOCKING_STATUSES = ['paye_confirme', 'attente_paiement_sur_place', 'en_attente'] as const;

export type BlockingRange = {
  startAt: Date;
  endAt: Date;
  lockId?: string;
};

/**
 * Récupère toutes les plages qui occupent un créneau sur une fenêtre donnée :
 * indisponibilités, réservations actives (expirées ignorées) et locks actifs.
 */
export async function fetchBlockingRanges(startUtc: Date, endUtc: Date): Promise<{
  unavailabilities: BlockingRange[];
  bookings: BlockingRange[];
  locks: BlockingRange[];
}> {
  const now = new Date();

  const [unavailabilities, bookingsRaw, locksRaw] = await Promise.all([
    prisma.unavailability.findMany({
      where: {
        AND: [{ startAt: { lt: endUtc } }, { endAt: { gt: startUtc } }],
      },
      select: { startAt: true, endAt: true },
    }),
    prisma.reservation.findMany({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { lt: endUtc } },
          { endAt: { gt: startUtc } },
          { status: { in: [...BLOCKING_STATUSES] } },
        ],
      },
      select: { startAt: true, endAt: true, status: true, holdExpiresAt: true },
    }),
    prisma.slotLock.findMany({
      where: {
        AND: [
          { startAt: { lt: endUtc } },
          { endAt: { gt: startUtc } },
          { expiresAt: { gt: now } },
        ],
      },
      select: { id: true, startAt: true, endAt: true },
    }),
  ]);

  // Libération paresseuse : ignorer toute réservation NON confirmée dont le hold
  // a expiré. Une réservation payée (paye_confirme) occupe toujours son créneau.
  const bookings: BlockingRange[] = bookingsRaw
    .filter((b) => !(b.status !== 'paye_confirme' && b.holdExpiresAt && b.holdExpiresAt < now))
    .map((b) => ({ startAt: b.startAt as Date, endAt: b.endAt as Date }));

  const locks: BlockingRange[] = locksRaw.map((l) => ({
    startAt: l.startAt,
    endAt: l.endAt,
    lockId: l.id,
  }));

  return {
    unavailabilities: unavailabilities.map((u) => ({ startAt: u.startAt, endAt: u.endAt })),
    bookings,
    locks,
  };
}

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
}

/**
 * Vérifie qu'un créneau est réservable :
 * 1. il correspond exactement à un créneau proposé par Sabrina (AvailabilitySlot),
 * 2. il ne tombe pas sur une indisponibilité,
 * 3. sa capacité n'est pas atteinte (réservations + verrous actifs).
 *
 * `excludeLockId` : le verrou du client courant (ne se bloque pas soi-même).
 */
export async function checkSlotBookable(
  startUtc: Date,
  endUtc: Date,
  excludeLockId?: string
): Promise<{ ok: boolean; reason?: string }> {
  // 1. Le créneau doit être proposé par Sabrina (match exact date/heure)
  const proposed = await prisma.availabilitySlot.findFirst({
    where: { startAt: startUtc, endAt: endUtc },
    select: { capacity: true },
  });
  if (!proposed) {
    return { ok: false, reason: 'Ce créneau n\'est pas proposé' };
  }

  const { unavailabilities, bookings, locks } = await fetchBlockingRanges(startUtc, endUtc);

  // 2. Indisponibilités (jour fermé, congés…)
  if (unavailabilities.some((u) => overlaps(startUtc, endUtc, u.startAt, u.endAt))) {
    return { ok: false, reason: 'Ce créneau est indisponible' };
  }

  // 3. Capacité : occupants (réservations + verrous, hors verrou courant)
  const occupants =
    bookings.filter((b) => overlaps(startUtc, endUtc, b.startAt, b.endAt)).length +
    locks.filter((l) => l.lockId !== excludeLockId && overlaps(startUtc, endUtc, l.startAt, l.endAt)).length;

  const capacity = Math.max(1, proposed.capacity);
  if (occupants >= capacity) {
    return { ok: false, reason: 'Ce créneau est complet' };
  }

  return { ok: true };
}

/**
 * Vérifie qu'un créneau est encore libre (compat).
 * Préférer `checkSlotBookable` qui vérifie aussi que le créneau est proposé.
 */
export async function isSlotFree(
  startUtc: Date,
  endUtc: Date,
  excludeLockId?: string
): Promise<boolean> {
  const result = await checkSlotBookable(startUtc, endUtc, excludeLockId);
  return result.ok;
}

/**
 * Crée un verrou temporaire de créneau (soft-lock).
 * Purge les verrous expirés, puis vérifie et pose le verrou dans une transaction
 * avec verrouillage de la ligne du créneau proposé (anti-double-booking concurrent).
 * Retourne le verrou créé, ou null si le créneau n'est pas réservable.
 */
export async function createSlotLock(
  startUtc: Date,
  endUtc: Date,
  serviceId?: string
): Promise<{ id: string; expiresAt: Date } | null> {
  const now = new Date();
  // Purge des verrous orphelins (aucun cron nécessaire)
  await prisma.slotLock.deleteMany({ where: { expiresAt: { lt: now } } });

  const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60000);

  return await prisma.$transaction(async (tx) => {
    // Verrouille la ligne du créneau proposé (SELECT ... FOR UPDATE)
    const rows = await tx.$queryRaw<{ id: string; capacity: number }[]>`
      SELECT id, capacity FROM availability_slots
      WHERE start_at = ${startUtc} AND end_at = ${endUtc}
      FOR UPDATE
    `;
    if (!rows || rows.length === 0) return null;

    // Indisponibilité ?
    const unavailable = await tx.unavailability.count({
      where: { AND: [{ startAt: { lt: endUtc } }, { endAt: { gt: startUtc } }] },
    });
    if (unavailable > 0) return null;

    // Occupants (réservations actives non expirées + verrous actifs)
    const bookingCount = await tx.reservation.count({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { lt: endUtc } },
          { endAt: { gt: startUtc } },
          { status: { in: [...BLOCKING_STATUSES] } },
          { OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }] },
        ],
      },
    });
    const lockCount = await tx.slotLock.count({
      where: {
        AND: [
          { startAt: { lt: endUtc } },
          { endAt: { gt: startUtc } },
          { expiresAt: { gt: now } },
        ],
      },
    });
    const capacity = Math.max(1, rows[0].capacity);
    if (bookingCount + lockCount >= capacity) return null;

    return tx.slotLock.create({
      data: {
        startAt: startUtc,
        endAt: endUtc,
        serviceId: serviceId ?? null,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
  });
}

/**
 * Libère un verrou de créneau (appelé après finalisation de la réservation).
 * Silencieux si le verrou n'existe plus.
 */
export async function releaseSlotLock(lockId?: string | null): Promise<void> {
  if (!lockId) return;
  try {
    await prisma.slotLock.deleteMany({ where: { id: lockId } });
  } catch (error) {
    console.error('[BOOKING] Erreur libération du verrou:', error);
  }
}
