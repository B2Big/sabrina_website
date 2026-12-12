'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, Loader2, Check, Lock } from 'lucide-react';

export type SelectedSlot = {
  start: string; // ISO UTC
  end: string; // ISO UTC
  lockId: string;
  date: string; // YYYY-MM-DD (Paris)
};

type SlotPickerProps = {
  serviceId?: string | null;
  onSlotChange: (slot: SelectedSlot | null) => void;
  onClosedChange?: (closed: boolean) => void;
};

type DaySlots = { date: string; slots: { start: string; end: string; remaining: number; category: string | null; label: string | null }[] };

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(iso));
}

function formatDay(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Paris',
  });
}

export function SlotPicker({ serviceId, onSlotChange, onClosedChange }: SlotPickerProps) {
  const [days, setDays] = useState<DaySlots[]>([]);
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState<SelectedSlot | null>(null);
  const [view, setView] = useState<'grid' | 'planning'>('grid');

  // Chargement différé : on ne requête qu'une fois le sélecteur visible à l'écran.
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Référence au créneau sélectionné pour libérer son verrou quand il change.
  const selectedRef = useRef<SelectedSlot | null>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  // Remonte l'état "réservations fermées" au parent (pour le bon message)
  useEffect(() => { onClosedChange?.(closed); }, [closed, onClosedChange]);
  const prevServiceRef = useRef<string | null | undefined>(undefined);

  // Libère un verrou posé par le client (best-effort, non bloquant).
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
          ? `/api/slots/upcoming?serviceId=${encodeURIComponent(serviceId)}&days=14`
          : `/api/slots/upcoming?days=14`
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
      setDays(data.days || []);
      if ((data.days || []).length === 0) {
        setError('Aucun créneau disponible pour le moment');
      }
    } catch {
      setError('Erreur réseau — réessayez');
      setDays([]);
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  // Chargement paresseux : on observe la visibilité du sélecteur.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || visible) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  // Fetch une fois visible, et à chaque changement de prestation.
  useEffect(() => {
    if (!visible) return;
    fetchUpcoming();
  }, [visible, fetchUpcoming]);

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
    // Déjà sélectionné : ne rien faire (évite le double verrou / double décrément)
    if (selected?.start === slot.start) return;

    // Mode consultation : aucune prestation choisie → pas de réservation possible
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
      // Nouveau verrou acquis : on libère l'ancien (changement de créneau)
      if (selected?.lockId) releaseLock(selected.lockId);
      const selection: SelectedSlot = {
        start: slot.start,
        end: slot.end,
        lockId: data.lockId,
        date: new Date(slot.start).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }),
      };
      setSelected(selection);
      onSlotChange(selection);

      // Décrémenter localement le nombre de places de ce créneau (optimistic)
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

  // Tant que le sélecteur n'est pas visible, aucun appel réseau : simple placeholder.
  if (!visible) {
    return (
      <div ref={containerRef} className="py-6 text-center text-slate-400 text-sm font-bold">
        Les créneaux disponibles s&apos;afficheront ici.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-6 text-slate-500 font-bold">
        <Loader2 className="w-5 h-5 animate-spin" />
        Chargement des disponibilités...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-center py-4 text-amber-600 text-sm font-bold bg-amber-50 border border-amber-200 rounded-xl px-4">
          {error}
        </p>
      )}

      {closed && (
        <p className="text-center py-6 text-rose-600 text-sm font-bold bg-rose-50 border border-rose-200 rounded-xl px-4">
          Les réservations sont temporairement fermées. Merci de revenir bientôt 🙏
        </p>
      )}

      {notice && (
        <p className="text-center py-3 text-sky-700 text-sm font-bold bg-sky-50 border border-sky-200 rounded-xl px-4">
          {notice}
        </p>
      )}

      {days.length === 0 && !error && !closed && (
        <p className="text-center py-4 text-slate-400 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl px-4">
          Aucun créneau proposé pour le moment
        </p>
      )}

      {days.length > 0 && (<>
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-2xl">
        <button type="button" onClick={() => setView('grid')} className={`min-h-[40px] rounded-xl text-sm font-black transition-colors ${view === 'grid' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'}`}>📅 Créneaux</button>
        <button type="button" onClick={() => setView('planning')} className={`min-h-[40px] rounded-xl text-sm font-black transition-colors ${view === 'planning' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'}`}>🏋️ Planning des cours</button>
      </div>

      {view === 'grid' && (<>
      {days.map((day) => (
        <div key={day.date} className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
          <p className="text-sm font-black text-slate-700 mb-2 capitalize">{formatDay(day.date)}</p>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
            {day.slots.map((slot) => {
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
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl text-sm font-black border-2 transition-all ${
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
            })}
          </div>
        </div>
      ))}
      </>)}

      {view === 'planning' && (
        <div className="space-y-3">
          {days.map((day) => (
            <div key={day.date} className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-sm font-black text-slate-700 mb-2 capitalize">{formatDay(day.date)}</p>
              <div className="space-y-1.5">
                {day.slots.map((slot) => {
                  const isSelected = selected?.start === slot.start;
                  const badge = slot.label?.trim() || (slot.category === 'Coaching' ? 'Coaching' : slot.category === 'Massages' ? 'Massage' : 'Créneau libre');
                  const cls = slot.category === 'Coaching' ? 'border-training/40 bg-training/5' : slot.category === 'Massages' ? 'border-care/40 bg-care/5' : 'border-slate-200 bg-white';
                  return (
                    <button
                      key={slot.start}
                      type="button"
                      disabled={locking}
                      onClick={() => handleSlotClick(slot)}
                      className={`w-full text-left rounded-xl border-2 px-3 py-2 flex items-center justify-between gap-2 ${isSelected ? 'bg-slate-900 text-white border-slate-900' : cls} disabled:opacity-50`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-black leading-tight">{formatTime(slot.start)}–{formatTime(slot.end)}</div>
                        <div className="text-[11px] font-bold leading-tight truncate">{badge}</div>
                      </div>
                      <span className="text-[11px] font-bold shrink-0">{slot.remaining > 1 ? `${slot.remaining} places` : '1 place'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      </>)}

      {selected && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border-2 border-emerald-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <Check className="w-5 h-5 shrink-0" />
            <div className="text-sm font-bold leading-tight">
              Créneau choisi : {new Date(selected.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à {formatTime(selected.start)}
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
