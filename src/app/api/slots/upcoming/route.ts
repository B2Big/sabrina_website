import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db-services';
import { maybeSyncGoogleUnavailabilities } from '@/lib/google-calendar';
import { getAvailableSlots, parseDayDate } from '@/lib/slots';
import { isBookingClosed } from '@/lib/settings';

/**
 * GET /api/slots/upcoming?serviceId=xxx&days=14
 *
 * Renvoie UNIQUEMENT les créneaux que Sabrina a proposés, groupés par jour,
 * sur les N prochains jours. Pas de fallback sur les horaires hebdo : seuls
 * les créneaux explicitement proposés sont retournés.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const serviceId = searchParams.get('serviceId');
    const days = Math.min(60, Math.max(1, Number(searchParams.get('days')) || 14));

    if (await isBookingClosed()) {
      return NextResponse.json({ closed: true, days: [], timezone: 'Europe/Paris' });
    }

    // serviceId optionnel : sans service, on renvoie TOUS les créneaux proposés
    // (mode consultation du planning côté client, avant choix d'une prestation).
    let service: { durationMinutes: number; category: string } | null = null;
    if (serviceId) {
      service = await prisma.service.findUnique({
        where: { id: serviceId },
        select: { durationMinutes: true, category: true },
      });
      if (!service) {
        return NextResponse.json({ error: 'Service introuvable' }, { status: 404 });
      }
    }

    const isCare = service ? service.category === 'Massages' || service.category === 'Cures' : false;
    const now = new Date();
    const horizon = new Date(now.getTime() + days * 24 * 3600 * 1000);

    // Tous les créneaux proposés sur la fenêtre, filtrés par catégorie du service
    const allProposed = await prisma.availabilitySlot.findMany({
      where: {
        AND: [
          { endAt: { gte: now } },
          { startAt: { lte: horizon } },
          // Seuls les créneaux (les anciens cours collectifs ne sont plus gérés)
          { kind: { not: 'class' } },
        ],
      },
      select: { startAt: true, endAt: true, category: true, capacity: true, label: true, serviceId: true },
    });

    let matching = service
      ? allProposed.filter((s) => {
          // Créneau attaché à un service précis : visible uniquement pour ce service
          if (s.serviceId) return s.serviceId === serviceId;
          if (!s.category) return true;
          if (s.category === 'Coaching') return service!.category === 'Coaching';
          if (s.category === 'Massages') return isCare;
          return true;
        })
      : allProposed; // consultation : toutes les propositions

    // Durée : privilégier les créneaux assez longs pour la prestation choisie.
    // Si Sabrina n'a proposé que des créneaux plus courts, on les garde tous
    // (compatibilité avec l'existant : le créneau proposé fait foi).
    if (service && service.durationMinutes > 0) {
      const minMs = service.durationMinutes * 60000;
      const adequate = matching.filter((s) => s.endAt.getTime() - s.startAt.getTime() >= minMs);
      if (adequate.length > 0) matching = adequate;
    }

    // Réservations actives sur la fenêtre (pour la capacité)
    const bookings = await prisma.reservation.findMany({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { lte: horizon } },
          { endAt: { gte: now } },
          { status: { not: 'annule' } },
        ],
      },
      select: { startAt: true, endAt: true },
    });

    // Verrous actifs (créneaux réservés 15 min par une autre cliente) : à compter aussi
    const locks = await prisma.slotLock.findMany({
      where: {
        AND: [
          { startAt: { lte: horizon } },
          { endAt: { gte: now } },
          { expiresAt: { gt: now } },
        ],
      },
      select: { startAt: true, endAt: true },
    });

    // Sync Google Calendar en lecture (limitée à 1 fois / 10 min, non bloquante)
    await Promise.race([
      maybeSyncGoogleUnavailabilities(),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);

    // Indisponibilités (journées fermées, congés, agenda Google) : à exclure
    const unavailabilities = await prisma.unavailability.findMany({
      where: {
        AND: [
          { startAt: { lte: horizon } },
          { endAt: { gte: now } },
        ],
      },
      select: { startAt: true, endAt: true },
    });

    // Toutes les occupations (réservations + verrous) pour le calcul de capacité
    const occupancies = [...bookings, ...locks];

    // Grouper par jour et calculer les créneaux disponibles
    const byDay = new Map<string, { start: string; end: string; remaining: number; category: string | null; label: string | null }[]>();

    for (const s of matching) {
      const dateStr = s.startAt.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
      const day = parseDayDate(dateStr);
      if (!day) continue;

      // Jour fermé / indisponible ? On exclut tout créneau qui chevauche une indispo
      const blocked = unavailabilities.some(
        (u) => u.startAt.getTime() < s.endAt.getTime() && u.endAt.getTime() > s.startAt.getTime()
      );
      if (blocked) continue;

      // Réservations + verrous qui chevauchent ce créneau proposé
      const count = occupancies.filter(
        (b) => b.startAt!.getTime() < s.endAt.getTime() && b.endAt!.getTime() > s.startAt.getTime()
      ).length;
      const remaining = Math.max(1, s.capacity) - count;
      if (remaining <= 0) continue; // complet

      if (!byDay.has(dateStr)) byDay.set(dateStr, []);
      byDay.get(dateStr)!.push({
        start: s.startAt.toISOString(),
        end: s.endAt.toISOString(),
        remaining,
        category: s.category,
        label: s.label,
      });
    }

    // Tri par date, puis par heure
    const result = Array.from(byDay.entries())
      .map(([date, slots]) => ({
        date,
        slots: slots.sort((a, b) => a.start.localeCompare(b.start)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({ days: result, timezone: 'Europe/Paris' });
  } catch (error) {
    console.error('[SLOTS-UPCOMING] Erreur:', error);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }
}
