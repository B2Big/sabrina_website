'use server'

import { prisma } from '@/lib/db-services'
import { revalidatePath } from 'next/cache'
import { buildLocalDateTime, parseDayDate } from '@/lib/slots'
import { isBookingClosed, setBookingClosed } from '@/lib/settings'

/**
 * Actions de la page /dispo — protégées par un jeton magique (DISPO_MAGIC_TOKEN).
 * Sabrina gère ses disponibilités SANS connexion admin : le jeton vit dans l'URL.
 */

function assertToken(token: string | undefined | null): void {
  const expected = process.env.DISPO_MAGIC_TOKEN
  if (!expected || !token || token !== expected) {
    throw new Error('Jeton invalide')
  }
}

function parseRange(start: string, end: string): { startAt: Date; endAt: Date } | null {
  const startAt = new Date(start)
  const endAt = new Date(end)
  if (isNaN(startAt.getTime()) || isNaN(endAt.getTime()) || endAt.getTime() <= startAt.getTime()) {
    return null
  }
  return { startAt, endAt }
}

export async function dispoGetData(token: string) {
  assertToken(token)

  const now = new Date()
  const horizon = new Date(now.getTime() + 60 * 24 * 3600 * 1000)

  const [availabilitySlots, unavailabilities, rules, reservations, services] = await Promise.all([
    prisma.availabilitySlot.findMany({
      where: { endAt: { gte: now }, startAt: { lte: horizon } },
      orderBy: { startAt: 'asc' },
    }),
    prisma.unavailability.findMany({
      where: { endAt: { gte: now }, startAt: { lte: horizon } },
      orderBy: { startAt: 'asc' },
    }),
    prisma.availabilityRule.findMany({
      where: { isActive: true },
      orderBy: { dayOfWeek: 'asc' },
    }),
    prisma.reservation.findMany({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { gte: now } },
          { startAt: { lte: horizon } },
          { status: { not: 'annule' } },
        ],
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        customerName: true,
        customerPhone: true,
        serviceTitle: true,
        totalAmount: true,
        paymentMethod: true,
        status: true,
        message: true,
      },
    }),
    // Catalogue des services = badges disponibles pour nommer un créneau
    prisma.service.findMany({
      orderBy: [{ category: 'asc' }, { order: 'asc' }],
      select: { id: true, title: true, category: true },
    }),
  ])

  const bookingClosed = await isBookingClosed()

  return {
    bookingClosed,
    availabilitySlots: availabilitySlots.map((s) => ({
      id: s.id,
      startAt: s.startAt.toISOString(),
      endAt: s.endAt.toISOString(),
      category: s.category,
      capacity: s.capacity,
      label: s.label,
      coach: s.coach,
      serviceId: s.serviceId,
      kind: s.kind,
    })),
    services: services.map((s) => ({ id: s.id, title: s.title, category: s.category })),
    unavailabilities: unavailabilities.map((u) => ({
      id: u.id,
      startAt: u.startAt.toISOString(),
      endAt: u.endAt.toISOString(),
      reason: u.reason,
    })),
    rules: rules.map((r) => ({
      id: r.id,
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
    })),
    reservations: reservations.map((r) => ({
      id: r.id,
      startAt: r.startAt ? r.startAt.toISOString() : null,
      endAt: r.endAt ? r.endAt.toISOString() : null,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      serviceTitle: r.serviceTitle,
      totalAmount: r.totalAmount,
      paymentMethod: r.paymentMethod,
      status: r.status,
      message: r.message,
    })),
  }
}

/**
 * Bascule un créneau d'1 heure (ex. "09:00" → 09h-10h) pour un jour donné.
 * Ajoute le créneau proposé s'il n'existe pas, le retire sinon.
 * Refuse si l'heure chevauche une réservation existante.
 */
export async function dispoToggleHour(
  token: string,
  dateStr: string,
  hour: string,
  category?: string | null,
  capacity?: number,
  label?: string | null,
  serviceId?: string | null
) {
  assertToken(token)

  const startAt = buildLocalDateTime(dateStr, `${hour}:00`)
  if (!startAt) return { success: false, error: 'Heure invalide' }
  const endAt = new Date(startAt.getTime() + 3600 * 1000)

  // Déjà proposé ? → retirer, sauf s'il porte une réservation active
  const existing = await prisma.availabilitySlot.findFirst({
    where: { startAt, endAt, kind: 'availability' },
  })
  if (existing) {
    const conflict = await prisma.reservation.findFirst({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { lt: endAt } },
          { endAt: { gt: startAt } },
          { status: { not: 'annule' } },
        ],
      },
      select: { id: true },
    })
    if (conflict) {
      return { success: false, error: 'Ce créneau porte une réservation : impossible de le retirer' }
    }
    await prisma.availabilitySlot.delete({ where: { id: existing.id } })
    revalidatePath('/')
    return { success: true, state: 'removed' }
  }

  // Vérifier qu'aucune réservation n'occupe cette heure
  const conflict = await prisma.reservation.findFirst({
    where: {
      AND: [
        { startAt: { not: null } },
        { startAt: { lt: endAt } },
        { endAt: { gt: startAt } },
        { status: { not: 'annule' } },
      ],
    },
    select: { id: true },
  })
  if (conflict) {
    return { success: false, error: 'Cette heure est déjà réservée par une cliente' }
  }

  await prisma.availabilitySlot.create({
    data: {
      startAt,
      endAt,
      category: category ?? null,
      capacity: Math.max(1, capacity || 1),
      label: label?.trim() || null,
      serviceId: serviceId ?? null,
      kind: 'availability',
    },
  })
  revalidatePath('/')
  return { success: true, state: 'added' }
}

export async function dispoAddSlot(token: string, start: string, end: string) {
  assertToken(token)
  const range = parseRange(start, end)
  if (!range) return { success: false, error: 'Créneau invalide' }

  await prisma.availabilitySlot.create({
    data: { startAt: range.startAt, endAt: range.endAt },
  })

  revalidatePath('/')
  return { success: true }
}

export async function dispoRemoveSlot(token: string, id: string) {
  assertToken(token)
  await prisma.availabilitySlot.deleteMany({ where: { id } })
  revalidatePath('/')
  return { success: true }
}

/** Ferme la journée choisie (indispo 08:00-20:00, heure locale Europe/Paris). */
export async function dispoCloseDay(token: string, dateStr: string) {
  assertToken(token)
  const startAt = buildLocalDateTime(dateStr, '08:00')
  const endAt = buildLocalDateTime(dateStr, '20:00')
  if (!startAt || !endAt) return { success: false, error: 'Date invalide' }

  await prisma.unavailability.create({
    data: { startAt, endAt, reason: 'Journée fermée', source: 'admin' },
  })

  revalidatePath('/')
  return { success: true }
}

export async function dispoRemoveUnavailability(token: string, id: string) {
  assertToken(token)
  await prisma.unavailability.deleteMany({ where: { id } })
  revalidatePath('/')
  return { success: true }
}

/**
 * Remplace TOUTES les heures proposées d'un jour en UN SEUL appel.
 * Les heures occupées par une réservation sont protégées (jamais supprimées,
 * jamais ajoutées par-dessus).
 */
/**
 * Ouvre ou ferme GLOBALEMENT les réservations (calendrier + planning des cours).
 * Fermé => les clientes ne voient plus aucun créneau et ne peuvent pas réserver,
 * jusqu'à réactivation par Sabrina.
 */
export async function dispoSetBookingOpen(token: string, open: boolean) {
  assertToken(token)
  await setBookingClosed(!open)
  revalidatePath('/')
  return { success: true, open }
}

/**
 * Vide TOUT le planning à venir : supprime tous les créneaux proposés et tous
 * les cours (passés inclus) SAUF ceux qui portent une réservation active.
 * Permet à Sabrina de « tout fermer » (calendrier + cours) d'un seul geste.
 */
export async function dispoClearAllSlots(token: string) {
  assertToken(token)

  const now = new Date()

  // Réservations actives futures à protéger
  const reservations = await prisma.reservation.findMany({
    where: {
      AND: [
        { startAt: { not: null } },
        { endAt: { gt: now } },
        { status: { not: 'annule' } },
      ],
    },
    select: { startAt: true, endAt: true },
  })

  const slots = await prisma.availabilitySlot.findMany({
    where: { endAt: { gt: now } },
    select: { id: true, startAt: true, endAt: true },
  })

  const ridesReservation = (s: { startAt: Date; endAt: Date }) =>
    reservations.some(
      (r) => r.startAt!.getTime() < s.endAt.getTime() && r.endAt!.getTime() > s.startAt.getTime()
    )

  const ids = slots.filter((s) => !ridesReservation(s)).map((s) => s.id)
  if (ids.length > 0) {
    await prisma.availabilitySlot.deleteMany({ where: { id: { in: ids } } })
  }

  revalidatePath('/')
  return { success: true, deleted: ids.length, kept: slots.length - ids.length }
}

export async function dispoSetHours(
  token: string,
  dateStr: string,
  hours: string[],
  category?: string | null,
  capacity?: number,
  label?: string | null,
  serviceId?: string | null
) {
  assertToken(token)

  const day = parseDayDate(dateStr)
  if (!day) return { success: false, error: 'Date invalide' }

  const desired = new Set((hours || []).filter((h) => /^([01]\d|2[0-3])$/.test(h)))
  const cap = Math.max(1, capacity || 1)

  // 1. Réservations actives du jour
  const reservations = await prisma.reservation.findMany({
    where: {
      AND: [
        { startAt: { not: null } },
        { startAt: { lt: day.end } },
        { endAt: { gt: day.start } },
        { status: { not: 'annule' } },
      ],
    },
    select: { startAt: true, endAt: true },
  })

  const overlapsReservation = (start: Date, end: Date) =>
    reservations.some((r) => r.startAt!.getTime() < end.getTime() && r.endAt!.getTime() > start.getTime())

  // 2. Slots déjà proposés ce jour-là POUR CETTE CATÉGORIE (ou tous si category null)
  const existing = await prisma.availabilitySlot.findMany({
    where: {
      AND: [
        { startAt: { gte: day.start } },
        { endAt: { lte: day.end } },
        { kind: 'availability' },
        category ? { category } : {},
      ],
    },
    select: { id: true, startAt: true },
  })

  const hourOf = (d: Date) =>
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).slice(0, 2)

  // 3. Supprimer les slots de cette catégorie non désirés (jamais ceux qui portent une réservation)
  const idsToDelete = existing
    .filter((s) => {
      const end = new Date(s.startAt.getTime() + 3600 * 1000)
      return !desired.has(hourOf(s.startAt)) && !overlapsReservation(s.startAt, end)
    })
    .map((s) => s.id)

  // 3bis. Slots conservés (heure désirée, non réservés) : on met à jour leur badge/places
  const idsToUpdate = existing
    .filter((s) => {
      const end = new Date(s.startAt.getTime() + 3600 * 1000)
      return desired.has(hourOf(s.startAt)) && !overlapsReservation(s.startAt, end)
    })
    .map((s) => s.id)

  // 4. Ajouter les heures manquantes (sauf si réservées)
  const existingHours = new Set(existing.map((s) => hourOf(s.startAt)))
  const toAdd: Date[] = []
  for (const h of desired) {
    if (existingHours.has(h)) continue
    const start = buildLocalDateTime(dateStr, `${h}:00`)
    if (!start) continue
    const end = new Date(start.getTime() + 3600 * 1000)
    if (overlapsReservation(start, end)) continue
    toAdd.push(start)
  }

  if (idsToDelete.length > 0) {
    await prisma.availabilitySlot.deleteMany({ where: { id: { in: idsToDelete } } })
  }
  if (idsToUpdate.length > 0) {
    await prisma.availabilitySlot.updateMany({
      where: { id: { in: idsToUpdate } },
      data: {
        category: category ?? null,
        capacity: cap,
        label: label?.trim() || null,
        serviceId: serviceId ?? null,
        kind: 'availability',
      },
    })
  }
  if (toAdd.length > 0) {
    await prisma.availabilitySlot.createMany({
      data: toAdd.map((startAt) => ({
        startAt,
        endAt: new Date(startAt.getTime() + 3600 * 1000),
        category: category ?? null,
        capacity: cap,
        label: label?.trim() || null,
        serviceId: serviceId ?? null,
        kind: 'availability',
      })),
    })
  }

  revalidatePath('/')
  return { success: true, deleted: idsToDelete.length, added: toAdd.length }
}

function addDaysStr(dateStr: string, n: number): string {
  // Midi local pour éviter tout glissement lié au changement d'heure
  const d = new Date(`${dateStr}T12:00:00`)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}

/**
 * Ajoute un COURS COLLECTIF au planning : horaires libres (ex. 09h15-10h15),
 * nom du cours (ex. "Body Pump"), coach, places, couleur, et répétition
 * hebdomadaire optionnelle (mêmes créneaux chaque semaine pendant N semaines).
 */
export async function dispoAddClass(
  token: string,
  dateStr: string,
  startTime: string,
  endTime: string,
  label: string,
  coach?: string | null,
  category?: string | null,
  capacity?: number,
  repeatWeeks?: number,
  serviceId?: string | null
) {
  assertToken(token)

  if (!parseDayDate(dateStr)) return { success: false, error: 'Date invalide' }
  const name = (label || '').trim()
  if (!name) return { success: false, error: 'Nom du cours requis' }

  const start0 = buildLocalDateTime(dateStr, startTime)
  const end0 = buildLocalDateTime(dateStr, endTime)
  if (!start0 || !end0 || end0.getTime() <= start0.getTime()) {
    return { success: false, error: 'Horaires invalides' }
  }

  const weeks = Math.min(26, Math.max(1, Math.floor(repeatWeeks || 1)))
  const cap = Math.max(1, capacity || 1)
  const coachName = coach?.trim() || null

  // Rattachement optionnel à une prestation : détermine la catégorie/couleur et
  // restreint la visibilité côté client à ce service précis.
  const finalServiceId = serviceId?.trim() || null
  let finalCategory = category ?? null
  if (finalServiceId) {
    const svc = await prisma.service.findUnique({
      where: { id: finalServiceId },
      select: { category: true },
    })
    if (svc) finalCategory = svc.category === 'Coaching' ? 'Coaching' : 'Massages'
  }

  let added = 0
  let skipped = 0

  for (let w = 0; w < weeks; w++) {
    const ds = addDaysStr(dateStr, w * 7)
    const start = buildLocalDateTime(ds, startTime)
    const end = buildLocalDateTime(ds, endTime)
    if (!start || !end) continue

    // Ne jamais créer par-dessus une réservation existante
    const conflict = await prisma.reservation.findFirst({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { lt: end } },
          { endAt: { gt: start } },
          { status: { not: 'annule' } },
        ],
      },
      select: { id: true },
    })
    if (conflict) {
      skipped++
      continue
    }

    const data = {
      category: finalCategory,
      capacity: cap,
      label: name,
      coach: coachName,
      serviceId: finalServiceId,
      kind: 'class',
    }

    const existing = await prisma.availabilitySlot.findFirst({
      where: { startAt: start, endAt: end, kind: 'class' },
      select: { id: true },
    })
    if (existing) {
      await prisma.availabilitySlot.update({ where: { id: existing.id }, data })
    } else {
      await prisma.availabilitySlot.create({ data: { startAt: start, endAt: end, ...data } })
    }
    added++
  }

  revalidatePath('/')
  return { success: true, added, skipped }
}

// ============================================
// ANNULATION & REMBOURSEMENT (depuis la fiche cliente)
// ============================================

import { stripe } from '@/lib/stripe'
import { sendCancellationToCustomer, sendRefundNotificationToCustomer } from '@/lib/resend'
import { deleteGoogleEventForReservation } from '@/lib/google-calendar'

/** Annule une réservation (créneau libéré, email client). */
export async function dispoCancelReservation(token: string, id: string) {
  assertToken(token)

  const reservation = await prisma.reservation.findUnique({ where: { id } })
  if (!reservation) return { success: false, error: 'Réservation introuvable' }

  // Une réservation déjà payée en ligne ne doit PAS être annulée "à vide" (sans
  // remboursement) : il faut passer par le remboursement.
  if (reservation.status === 'paye_confirme') {
    return {
      success: false,
      error: "Cette réservation est déjà payée : utilisez « Rembourser » pour l'annuler avec remboursement.",
    }
  }

  const updated = await prisma.reservation.updateMany({
    where: { id, status: { not: 'annule' } },
    data: { status: 'annule' },
  })
  if (updated.count === 0) return { success: false, error: 'Réservation déjà annulée' }

  // Supprimer l'événement Google Calendar si présent
  try {
    await deleteGoogleEventForReservation(reservation.googleEventId)
  } catch {}

  // Email client (non bloquant)
  try {
    await sendCancellationToCustomer({
      customerName: reservation.customerName,
      customerEmail: reservation.customerEmail,
      reservationId: reservation.id,
      refunded: false,
    })
  } catch {}

  revalidatePath('/')
  return { success: true }
}

/**
 * Rembourse une réservation payée en ligne (refund Stripe) puis l'annule.
 * Le webhook charge.refunded confirmera côté Stripe (idempotent).
 */
export async function dispoRefundReservation(token: string, id: string) {
  assertToken(token)

  const reservation = await prisma.reservation.findUnique({ where: { id } })
  if (!reservation) return { success: false, error: 'Réservation introuvable' }

  if (reservation.status !== 'paye_confirme') {
    return { success: false, error: 'Cette réservation n\'est pas payée en ligne' }
  }

  if (!reservation.stripePaymentId) {
    return { success: false, error: 'Aucun paiement Stripe lié à cette réservation' }
  }

  // 1. Remboursement Stripe (montant complet)
  try {
    await stripe.refunds.create({ payment_intent: reservation.stripePaymentId })
  } catch (stripeError: any) {
    console.error('[DISPO] Échec remboursement Stripe:', stripeError?.message)
    return { success: false, error: 'Remboursement refusé par Stripe : ' + (stripeError?.message || 'erreur inconnue') }
  }

  // 2. Annuler la réservation (libère le créneau)
  await prisma.reservation.updateMany({
    where: { id, status: { not: 'annule' } },
    data: { status: 'annule' },
  })

  // 3. Supprimer l'événement Google Calendar si présent
  try {
    await deleteGoogleEventForReservation(reservation.googleEventId)
  } catch {}

  // 4. Email client (non bloquant)
  try {
    await sendRefundNotificationToCustomer({
      customerName: reservation.customerName,
      customerEmail: reservation.customerEmail,
      reservationId: reservation.id,
    })
  } catch {}

  revalidatePath('/')
  return { success: true }
}
