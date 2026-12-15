'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Clock, Check, Lock, ChevronLeft, ChevronRight, Mail, Phone } from 'lucide-react';
import { CONTACT_INFO } from '@/data/content';

export type SelectedSlot = {
  start: string; // ISO UTC
  end: string; // ISO UTC
  lockId: string;
  date: string; // YYYY-MM-DD (Paris)
  expiresAt?: string; // ISO UTC — expiration du verrou
};

type SlotPickerProps = {
  serviceId?: string | null;
  onSlotChange: (slot: SelectedSlot | null) => void;
  onClosedChange?: (closed: boolean) => void;
  onStatusChange?: (status: 'loading' | 'ok' | 'empty' | 'closed') => void;
};

type ApiSlot = { start: string; end: string; remaining: number; category: string | null; label: string | null };
type DaySlots = { date: string; slots: ApiSlot[] };

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(iso));
}

function hourParis(iso: string): number {
  return parseInt(
    new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).format(new Date(iso)),
    10
  );
}

function formatDayLong(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Paris',
  });
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

/** Grille du mois (lundi en premier), clés YYYY-MM-DD. */
function monthCells(year: number, month: number): { key: string; day: number }[] {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: { key: string; day: number }[] = [];
  for (let i = 0; i < offset; i++) cells.push({ key: '', day: 0 });
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ key: `${year}-${pad(month + 1)}-${pad(d)}`, day: d });
  }
  return cells;
}

export function SlotPicker({ serviceId, onSlotChange, onClosedChange, onStatusChange }: SlotPickerProps) {
  const [days, setDays] = useState<DaySlots[]>([]);
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState<SelectedSlot | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const selectedRef = useRef<SelectedSlot | null>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { onClosedChange?.(closed); }, [closed, onClosedChange]);
  const prevServiceRef = useRef<string | null | undefined>(undefined);

  const releaseLock = useCallback((lockId?: string | null) => {
    if (!lockId) return;
    fetch('/api/slots/lock', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lockId }),
    }).catch(() => {});
  }, []);

  const fetchUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        serviceId
          ? `/api/slots/upcoming?serviceId=${encodeURIComponent(serviceId)}&days=30`
          : `/api/slots/upcoming?days=30`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Impossible de charger les créneaux');
        setDays([]);
        return;
      }
      if (data.closed) {
        setClosed(true);
        setDays([]);
        return;
      }
      setClosed(false);
      const list: DaySlots[] = data.days || [];
      setDays(list);
      // Sélectionne par défaut le premier jour avec des créneaux
      if (list.length > 0) {
        setSelectedDay((prev) => (prev && list.some((d) => d.date === prev) ? prev : list[0].date));
        const [y, m] = list[0].date.split('-').map(Number);
        setViewMonth({ year: y, month: m - 1 });
      }
    } catch {
      setError('Erreur réseau — réessayez');
      setDays([]);
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    fetchUpcoming();
  }, [fetchUpcoming]);

  useEffect(() => {
    if (loading) { onStatusChange?.('loading'); return; }
    if (closed) { onStatusChange?.('closed'); return; }
    if (days.length === 0) { onStatusChange?.('empty'); return; }
    onStatusChange?.('ok');
  }, [loading, closed, days, onStatusChange]);

  // Changement de prestation : libère le verrou courant et réinitialise la sélection.
  useEffect(() => {
    if (prevServiceRef.current === undefined) {
      prevServiceRef.current = serviceId;
      return;
    }
    if (prevServiceRef.current !== serviceId) {
      const prev = selectedRef.current;
      if (prev?.lockId) releaseLock(prev.lockId);
      setSelected(null);
      onSlotChange(null);
      prevServiceRef.current = serviceId;
    }
  }, [serviceId, onSlotChange, releaseLock]);

  const handleSlotClick = async (slot: { start: string; end: string }) => {
    if (selected?.start === slot.start) return;

    if (!serviceId) {
      setNotice("Sélectionnez d'abord une prestation pour réserver ce créneau.");
      return;
    }
    setNotice(null);

    setLocking(true);
    setError(null);
    try {
      const res = await fetch('/api/slots/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start: slot.start, end: slot.end, serviceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Créneau indisponible');
        return;
      }
      if (selected?.lockId) releaseLock(selected.lockId);
      const selection: SelectedSlot = {
        start: slot.start,
        end: slot.end,
        lockId: data.lockId,
        date: new Date(slot.start).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }),
        expiresAt: data.expiresAt,
      };
      setSelected(selection);
      onSlotChange(selection);

      setDays((prev) =>
        prev.map((day) => ({
          ...day,
          slots: day.slots.map((s) =>
            s.start === slot.start ? { ...s, remaining: Math.max(0, s.remaining - 1) } : s
          ),
        }))
      );
    } catch {
      setError('Erreur réseau — réessayez');
    } finally {
      setLocking(false);
    }
  };

  const clearSelection = () => {
    if (selected?.lockId) releaseLock(selected.lockId);
    setSelected(null);
    onSlotChange(null);
  };

  const dayByDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const currentDay = selectedDay ? dayByDate.get(selectedDay) : undefined;

  const grouped = useMemo(() => {
    if (!currentDay) return { morning: [] as ApiSlot[], afternoon: [] as ApiSlot[], evening: [] as ApiSlot[] };
    const morning: ApiSlot[] = [];
    const afternoon: ApiSlot[] = [];
    const evening: ApiSlot[] = [];
    for (const s of currentDay.slots) {
      const h = hourParis(s.start);
      if (h < 12) morning.push(s);
      else if (h < 17) afternoon.push(s);
      else evening.push(s);
    }
    return { morning, afternoon, evening };
  }, [currentDay]);

  if (loading) return null;

  if (closed && days.length === 0) {
    return (
      <p className="text-center py-6 text-rose-600 text-sm font-bold bg-rose-50 border border-rose-200 rounded-xl px-4">
        Les réservations sont temporairement fermées. Merci de revenir bientôt 🙏
      </p>
    );
  }

  const cells = monthCells(viewMonth.year, viewMonth.month);
  const canGoPrev = (() => {
    const now = new Date();
    return viewMonth.year > now.getFullYear() || (viewMonth.year === now.getFullYear() && viewMonth.month > now.getMonth());
  })();

  // Aucun créneau disponible : on affiche quand même le calendrier + un message clair
  if (days.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 md:gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-3 md:p-4 md:w-[300px]">
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => setViewMonth((v) => {
                  const d = new Date(Date.UTC(v.year, v.month - 1, 1));
                  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
                })}
                disabled={!canGoPrev}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                aria-label="Mois précédent"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-black text-slate-900 capitalize">
                {MONTHS[viewMonth.month]} {viewMonth.year}
              </span>
              <button
                type="button"
                onClick={() => setViewMonth((v) => {
                  const d = new Date(Date.UTC(v.year, v.month + 1, 1));
                  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
                })}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Mois suivant"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map((d, i) => (
                <span key={i} className="text-center text-[10px] font-black text-slate-400 uppercase">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, i) => {
                if (!cell.key) return <span key={`empty-${i}`} />;
                return (
                  <span key={cell.key} className="h-9 flex items-center justify-center rounded-lg text-xs font-black text-slate-300">
                    {cell.day}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 md:p-5 flex flex-col justify-center gap-3">
            <p className="font-black text-amber-900 text-base md:text-lg">
              Aucun créneau disponible pour le moment
            </p>
            <p className="text-sm text-amber-900/90 font-medium leading-relaxed">
              Sabrina est complète sur les prochains jours. De nouvelles disponibilités sont ajoutées régulièrement : n&apos;hésitez pas à revenir un peu plus tard ou à la contacter directement pour être prévenu(e) dès qu&apos;un créneau se libère.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <a
                href={`mailto:${CONTACT_INFO.email}?subject=Demande%20de%20cr%C3%A9neau%20-%20Sab-Fit`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 text-white font-black text-sm hover:bg-slate-800 transition-colors"
              >
                <Mail className="w-4 h-4" />
                {CONTACT_INFO.email}
              </a>
              <a
                href={`tel:${CONTACT_INFO.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white border-2 border-amber-300 text-amber-900 font-black text-sm hover:bg-amber-100 transition-colors"
              >
                <Phone className="w-4 h-4" />
                {CONTACT_INFO.phone}
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderSlotButton = (slot: ApiSlot) => {
    const isSelected = selected?.start === slot.start;
    const badge = slot.label?.trim() || (slot.category === 'Coaching' ? 'Coaching' : slot.category === 'Massages' ? 'Massage' : null);
    const typeColor = slot.category === 'Coaching'
      ? 'border-training text-training'
      : slot.category === 'Massages'
        ? 'border-care text-care'
        : 'border-slate-200 text-slate-700';
    return (
      <button
        key={slot.start}
        type="button"
        disabled={locking}
        onClick={() => handleSlotClick(slot)}
        className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl text-sm font-black border-2 transition-all ${
          isSelected
            ? 'bg-slate-900 text-white border-slate-900 shadow-lg'
            : `bg-white ${typeColor} hover:bg-slate-50`
        } disabled:opacity-50`}
      >
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {formatTime(slot.start)}
        </span>
        {badge && (
          <span
            className={`max-w-full truncate text-[9px] font-bold leading-none ${isSelected ? 'text-slate-300' : typeColor.split(' ')[1]}`}
            title={slot.label || undefined}
          >
            {badge}
          </span>
        )}
        {slot.remaining > 1 && (
          <span className={`text-[9px] font-bold ${isSelected ? 'text-slate-200' : 'text-emerald-600'}`}>
            {slot.remaining} places
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-center py-4 text-amber-600 text-sm font-bold bg-amber-50 border border-amber-200 rounded-xl px-4">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-center py-3 text-sky-700 text-sm font-bold bg-sky-50 border border-sky-200 rounded-xl px-4">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 md:gap-6">
        {/* Calendrier */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 md:p-4 md:w-[300px]">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setViewMonth((v) => {
                const d = new Date(Date.UTC(v.year, v.month - 1, 1));
                return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
              })}
              disabled={!canGoPrev}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              aria-label="Mois précédent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-black text-slate-900 capitalize">
              {MONTHS[viewMonth.month]} {viewMonth.year}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((v) => {
                const d = new Date(Date.UTC(v.year, v.month + 1, 1));
                return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
              })}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Mois suivant"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((d, i) => (
              <span key={i} className="text-center text-[10px] font-black text-slate-400 uppercase">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, i) => {
              if (!cell.key) return <span key={`empty-${i}`} />;
              const hasSlots = dayByDate.has(cell.key);
              const isSelectedDay = selectedDay === cell.key;
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={!hasSlots}
                  onClick={() => setSelectedDay(cell.key)}
                  className={`h-9 rounded-lg text-xs font-black transition-colors relative ${
                    isSelectedDay
                      ? 'bg-slate-900 text-white shadow'
                      : hasSlots
                        ? 'text-slate-900 hover:bg-slate-100'
                        : 'text-slate-300 cursor-default'
                  }`}
                >
                  {cell.day}
                  {hasSlots && !isSelectedDay && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-care" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-3 text-center">
            Les jours avec un point ont des créneaux disponibles.
          </p>
        </div>

        {/* Créneaux du jour sélectionné */}
        <div>
          {currentDay ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-sm font-black text-slate-700 mb-3 capitalize">{formatDayLong(currentDay.date)}</p>

              {currentDay.slots.length === 0 ? (
                <p className="text-xs text-slate-400 font-medium">Aucun créneau ce jour.</p>
              ) : (
                <div className="space-y-3">
                  {([
                    ['Matin', grouped.morning],
                    ['Après-midi', grouped.afternoon],
                    ['Soir', grouped.evening],
                  ] as const).map(([label, list]) =>
                    list.length > 0 ? (
                      <div key={label}>
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">{label}</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {list.map(renderSlotButton)}
                        </div>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center text-xs text-slate-400 font-medium">
              Sélectionnez un jour avec un point pour voir les horaires.
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border-2 border-emerald-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <Check className="w-5 h-5 shrink-0" />
            <div className="text-sm font-bold leading-tight">
              Créneau choisi : {new Date(selected.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} de {formatTime(selected.start)} à {formatTime(selected.end)}
            </div>
          </div>
          <button
            type="button"
            onClick={clearSelection}
            className="text-xs font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-900 shrink-0"
          >
            Changer
          </button>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
        <Lock className="w-3 h-3 shrink-0" />
        Votre créneau est réservé 15 minutes le temps de finaliser votre réservation.
      </p>
    </div>
  );
}
