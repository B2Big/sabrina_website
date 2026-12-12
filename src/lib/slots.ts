/**
 * Logique de calcul des créneaux disponibles (booking).
 *
 * Conventions :
 * - Toutes les dates sont stockées/manipulées en UTC (Date).
 * - Les entrées utilisateur ("YYYY-MM-DD", "HH:MM") sont en Europe/Paris.
 * - Un créneau disponible = plage d'ouverture − (chevauchements + buffers + verrous actifs).
 */

export type TimeSlot = { start: Date; end: Date };

export type AvailabilityRuleInput = {
  dayOfWeek: number; // 0 = dimanche ... 6 = samedi
  startTime: string; // "HH:MM" heure locale
  endTime: string; // "HH:MM" heure locale
  bufferMinutes: number;
};

export type SlotsInput = {
  dateStr: string; // "YYYY-MM-DD" (jour local Europe/Paris)
  durationMinutes: number; // durée d'une prestation
  rules: AvailabilityRuleInput[];
  // Créneaux explicitement proposés par Sabrina pour CE jour : s'ils existent,
  // ils remplacent les horaires hebdo (disponibilités à la demande).
  proposedSlots?: { startAt: Date; endAt: Date }[];
  unavailabilities: { startAt: Date; endAt: Date }[];
  bookings: { startAt: Date; endAt: Date }[];
  now?: Date;
};

const PARIS_TZ = 'Europe/Paris';

/** Pas de découpe : créneaux proposés toutes les 30 minutes */
export const STEP_MINUTES = 30;

/** Horaires par défaut si aucune règle n'est enregistrée (alignés sur le site) */
export const DEFAULT_AVAILABILITY: Omit<AvailabilityRuleInput, 'bufferMinutes'>[] = [
  { dayOfWeek: 1, startTime: '08:00', endTime: '20:00' }, // lundi
  { dayOfWeek: 2, startTime: '08:00', endTime: '20:00' }, // mardi
  { dayOfWeek: 3, startTime: '08:00', endTime: '20:00' }, // mercredi
  { dayOfWeek: 4, startTime: '08:00', endTime: '20:00' }, // jeudi
  { dayOfWeek: 5, startTime: '08:00', endTime: '20:00' }, // vendredi
  { dayOfWeek: 6, startTime: '09:00', endTime: '18:00' }, // samedi
  // dimanche : fermé
];

/**
 * Offset en minutes entre l'heure locale d'un fuseau et UTC, pour un instant donné.
 * Gère correctement les changements d'heure été/hiver (DST).
 */
export function tzOffsetMinutes(instant: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts: Record<string, number> = {};
  for (const part of dtf.formatToParts(instant)) {
    if (part.type !== 'literal') parts[part.type] = parseInt(part.value, 10);
  }

  const hour = parts.hour % 24; // Intl peut renvoyer 24 pour minuit
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, hour, parts.minute, parts.second);
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/**
 * Valide "YYYY-MM-DD" et retourne [minuit local, minuit local + 24h] en UTC.
 * Retourne null si la date est invalide.
 */
export function parseDayDate(dateStr: string): { start: Date; end: Date } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  const midnightUtc = new Date(Date.UTC(year, month - 1, day));
  // Vérifie que la date est réelle (rejette 2026-02-30)
  if (
    midnightUtc.getUTCFullYear() !== year ||
    midnightUtc.getUTCMonth() !== month - 1 ||
    midnightUtc.getUTCDate() !== day
  ) {
    return null;
  }

  const offset = tzOffsetMinutes(midnightUtc, PARIS_TZ);
  const start = new Date(midnightUtc.getTime() - offset * 60000);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start, end };
}

/**
 * Jour de la semaine (0 = dimanche ... 6 = samedi) d'une date "YYYY-MM-DD".
 * Retourne null si la date est invalide.
 */
export function dayOfWeekOf(dateStr: string): number | null {
  const day = parseDayDate(dateStr);
  if (!day) return null;
  // Le jour calendaire est identique quel que soit le fuseau : utiliser la date UTC directe
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Convertit "HH:MM" (heure locale du jour) en instant UTC, en tenant compte du DST. */
function localTimeToUtc(dayStart: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number);
  const guess = new Date(dayStart.getTime() + (h * 60 + m) * 60000);
  // `dayStart` a été calculé avec l'offset de minuit ; si l'offset change dans
  // la journée (changement d'heure), l'instant doit être corrigé.
  const offsetAtGuess = tzOffsetMinutes(guess, PARIS_TZ);
  const offsetAtDayStart = tzOffsetMinutes(dayStart, PARIS_TZ);
  if (offsetAtGuess !== offsetAtDayStart) {
    return new Date(guess.getTime() + (offsetAtDayStart - offsetAtGuess) * 60000);
  }
  return guess;
}

/**
 * Construit l'instant UTC correspondant à "YYYY-MM-DD HH:MM" en heure de Paris.
 * Retourne null si la date ou l'heure est invalide.
 */
export function buildLocalDateTime(dateStr: string, time: string): Date | null {
  const day = parseDayDate(dateStr);
  if (!day) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return localTimeToUtc(day.start, `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/** Statut d'un créneau du jour (vue type Doctolib) */
export type DaySlotStatus = 'available' | 'booked' | 'unavailable';
export type DaySlot = { start: Date; end: Date; status: DaySlotStatus };

/** Fenêtres d'ouverture du jour (créneaux proposés OU horaires hebdo) */
function getDayWindows(
  input: SlotsInput,
  day: { start: Date; end: Date },
  dayOfWeek: number
): { start: Date; end: Date; bufferMinutes: number }[] {
  if (input.proposedSlots && input.proposedSlots.length > 0) {
    // Mode "créneaux proposés par Sabrina" : ces créneaux remplacent les horaires hebdo
    return input.proposedSlots
      .filter(
        (s) =>
          s.startAt.getTime() >= day.start.getTime() &&
          s.endAt.getTime() <= day.end.getTime() &&
          s.endAt.getTime() > s.startAt.getTime()
      )
      .map((s) => ({ start: s.startAt, end: s.endAt, bufferMinutes: 0 }));
  }

  // Mode horaires hebdo (fallback : horaires par défaut)
  const dayRules: AvailabilityRuleInput[] = input.rules.filter((r) => r.dayOfWeek === dayOfWeek);
  const effectiveRules: AvailabilityRuleInput[] =
    dayRules.length > 0
      ? dayRules
      : DEFAULT_AVAILABILITY.filter((r) => r.dayOfWeek === dayOfWeek).map((r) => ({
          ...r,
          bufferMinutes: 0,
        }));

  return effectiveRules.map((r) => ({
    start: localTimeToUtc(day.start, r.startTime),
    end: localTimeToUtc(day.start, r.endTime),
    bufferMinutes: r.bufferMinutes,
  }));
}

/**
 * Génère la grille complète du jour avec le statut de chaque créneau
 * (available / booked / unavailable) — la vue "Doctolib" du sélecteur.
 */
export function getDaySlots(input: SlotsInput): DaySlot[] {
  const { dateStr, durationMinutes, now = new Date() } = input;

  if (durationMinutes <= 0) return [];

  const day = parseDayDate(dateStr);
  if (!day) return [];

  const dayOfWeek = dayOfWeekOf(dateStr);
  if (dayOfWeek === null) return [];

  const windows = getDayWindows(input, day, dayOfWeek);
  const result: DaySlot[] = [];
  const seen = new Set<string>();

  for (const win of windows) {
    if (win.end.getTime() <= win.start.getTime()) continue;

    const bufferMs = win.bufferMinutes * 60000;

    for (
      let t = win.start.getTime();
      t + durationMinutes * 60000 <= win.end.getTime();
      t += STEP_MINUTES * 60000
    ) {
      const slotStart = t;
      const slotEnd = t + durationMinutes * 60000;

      const key = `${slotStart}-${slotEnd}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Déjà passé ?
      if (slotStart <= now.getTime()) {
        result.push({ start: new Date(slotStart), end: new Date(slotEnd), status: 'unavailable' });
        continue;
      }

      // Chevauche une indisponibilité ?
      const blockedByUnavailability = input.unavailabilities.some((u) =>
        overlaps(slotStart, slotEnd, u.startAt.getTime(), u.endAt.getTime())
      );
      if (blockedByUnavailability) {
        result.push({ start: new Date(slotStart), end: new Date(slotEnd), status: 'unavailable' });
        continue;
      }

      // Chevauche une réservation existante (+ buffer autour) ?
      const blockedByBooking = input.bookings.some((b) =>
        overlaps(slotStart, slotEnd, b.startAt.getTime() - bufferMs, b.endAt.getTime() + bufferMs)
      );
      if (blockedByBooking) {
        result.push({ start: new Date(slotStart), end: new Date(slotEnd), status: 'booked' });
        continue;
      }

      result.push({ start: new Date(slotStart), end: new Date(slotEnd), status: 'available' });
    }
  }

  return result.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Calcule les créneaux libres d'un jour donné pour une prestation
 * (filtrés depuis la grille complète de getDaySlots).
 */
export function getAvailableSlots(input: SlotsInput): TimeSlot[] {
  return getDaySlots(input)
    .filter((s) => s.status === 'available')
    .map((s) => ({ start: s.start, end: s.end }));
}
