/**
 * Formate une durée en minutes vers un texte lisible ("30 min", "1h", "1h30", "2h").
 */
export function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '1h';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

/**
 * Texte d'affichage d'une prestation : "1h", "5 x 1h", "10 x 1h30"...
 * (durée d'une séance × nombre de séances incluses).
 */
export function formatServiceDuration(durationMinutes: number, sessionsIncluded = 1): string {
  const unit = formatMinutes(durationMinutes);
  return sessionsIncluded > 1 ? `${sessionsIncluded} x ${unit}` : unit;
}
