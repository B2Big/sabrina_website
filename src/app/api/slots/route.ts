import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db-services';
import { fetchBlockingRanges } from '@/lib/booking';
import { getAvailableSlots, getDaySlots, parseDayDate, dayOfWeekOf, DEFAULT_AVAILABILITY } from '@/lib/slots';

/**
 * GET /api/slots?serviceId=xxx&date=YYYY-MM-DD
 *
 * Retourne les créneaux libres du jour (Europe/Paris) pour une prestation.
 * - Les horaires viennent des règles admin (ou des horaires par défaut).
 * - Réservations actives, indisponibilités et verrous actifs retirent les créneaux.
 * - Les verrous expirés sont ignorés (libération paresseuse).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const serviceId = searchParams.get('serviceId');
    const dateStr = searchParams.get('date');

    if (!serviceId || !dateStr) {
      return NextResponse.json(
        { error: 'Paramètres manquants : serviceId et date (YYYY-MM-DD) requis' },
        { status: 400 }
      );
    }

    const day = parseDayDate(dateStr);
    if (!day) {
      return NextResponse.json(
        { error: 'Date invalide — format attendu : YYYY-MM-DD' },
        { status: 400 }
      );
    }

    const dayOfWeek = dayOfWeekOf(dateStr);
    if (dayOfWeek === null) {
      return NextResponse.json({ error: 'Date invalide' }, { status: 400 });
    }

    // 1. Prestation (durée + catégorie)
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      select: { durationMinutes: true, category: true },
    });

    if (!service) {
      return NextResponse.json({ error: 'Service introuvable' }, { status: 404 });
    }

    // 2. Règles de disponibilité actives
    const rules = await prisma.availabilityRule.findMany({
      where: { isActive: true },
      select: { dayOfWeek: true, startTime: true, endTime: true, bufferMinutes: true },
    });

    // 3. Tout ce qui occupe des créneaux ce jour-là (indispos + réservations + verrous)
    const blocking = await fetchBlockingRanges(day.start, day.end);
    const bookings = [...blocking.bookings, ...blocking.locks.map((l) => ({ startAt: l.startAt, endAt: l.endAt }))];

    // 3b. Créneaux proposés ponctuellement par Sabrina (priment sur les horaires hebdo)
    const allProposed = await prisma.availabilitySlot.findMany({
      where: {
        AND: [{ startAt: { lt: day.end } }, { endAt: { gt: day.start } }],
      },
      select: { startAt: true, endAt: true, category: true, capacity: true },
    });

    // Filtrer par catégorie du service (un créneau "Massages" couvre aussi les "Cures")
    const isCare = service.category === 'Massages' || service.category === 'Cures';
    const proposedSlots = allProposed.filter((s) => {
      if (!s.category) return true; // "les deux"
      if (s.category === 'Coaching') return service.category === 'Coaching';
      if (s.category === 'Massages') return isCare;
      return true;
    });

    // Capacité : un créneau proposé est "complet" si ses réservations atteignent sa capacité
    const fullSlots = proposedSlots.filter((s) => {
      const count = blocking.bookings.filter(
        (b) => b.startAt.getTime() < s.endAt.getTime() && b.endAt.getTime() > s.startAt.getTime()
      ).length;
      return count >= s.capacity;
    });

    const availableProposed = proposedSlots.filter(
      (s) => !fullSlots.some((f) => f.startAt.getTime() === s.startAt.getTime() && f.endAt.getTime() === s.endAt.getTime())
    );

    // Les créneaux complets sont rendus indisponibles (affichés "complet" dans l'overview)
    const fullAsUnavailable = fullSlots.map((s) => ({ startAt: s.startAt, endAt: s.endAt }));

    // 4. Calcul des créneaux libres + grille complète du jour (vue Doctolib)
    const slotInput = {
      dateStr,
      durationMinutes: service.durationMinutes,
      rules: rules.length > 0 ? rules : DEFAULT_AVAILABILITY.map((r) => ({ ...r, bufferMinutes: 0 })),
      proposedSlots: availableProposed.map((s) => ({ startAt: s.startAt, endAt: s.endAt })),
      unavailabilities: [
        ...blocking.unavailabilities.map((u) => ({ startAt: u.startAt, endAt: u.endAt })),
        ...fullAsUnavailable,
      ],
      bookings,
      now: new Date(),
    };

    const slots = getAvailableSlots(slotInput);
    const overview = getDaySlots(slotInput);

    // Places restantes par créneau proposé (pour l'affichage "X places")
    const remainingByHour = new Map<string, number>();
    for (const s of availableProposed) {
      const count = blocking.bookings.filter(
        (b) => b.startAt.getTime() < s.endAt.getTime() && b.endAt.getTime() > s.startAt.getTime()
      ).length;
      const hour = s.startAt.toLocaleTimeString('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).slice(0, 2);
      remainingByHour.set(hour, Math.max(1, s.capacity) - count);
    }

    const slotRemaining = (startIso: string) => {
      const hour = new Date(startIso).toLocaleTimeString('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).slice(0, 2);
      return remainingByHour.get(hour) ?? 1;
    };

    return NextResponse.json({
      date: dateStr,
      timezone: 'Europe/Paris',
      durationMinutes: service.durationMinutes,
      dayOfWeek,
      slots: slots.map((s) => ({ start: s.start.toISOString(), end: s.end.toISOString(), remaining: slotRemaining(s.start.toISOString()) })),
      overview: overview.map((s) => ({
        start: s.start.toISOString(),
        end: s.end.toISOString(),
        status: s.status,
        remaining: s.status === 'available' ? slotRemaining(s.start.toISOString()) : 0,
      })),
    });
  } catch (error) {
    console.error('[SLOTS] Erreur lors du calcul des créneaux:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
