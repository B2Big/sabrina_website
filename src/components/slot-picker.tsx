'use client';

import { useState, useCallback, useEffect } from 'react';
import { Calendar, Clock, Loader2, Lock, Check } from 'lucide-react';

export type SelectedSlot = {
  start: string; // ISO UTC
  end: string; // ISO UTC
  lockId: string;
  date: string; // YYYY-MM-DD (Paris)
};

type SlotPickerProps = {
  serviceId: string;
  onSlotChange: (slot: SelectedSlot | null) => void;
};

function todayInParis(): string {
  // Format YYYY-MM-DD du jour courant à Paris
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
}

function formatSlotTime(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  }).format(new Date(iso));
}

export function SlotPicker({ serviceId, onSlotChange }: SlotPickerProps) {
  const [date, setDate] = useState<string>('');
  const [slots, setSlots] = useState<{ start: string; end: string }[]>([]);
  const [overview, setOverview] = useState<{ start: string; end: string; status: string; remaining?: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedSlot | null>(null);

  const minDate = todayInParis();

  const fetchSlots = useCallback(async (dateStr: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/slots?serviceId=${encodeURIComponent(serviceId)}&date=${dateStr}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Impossible de charger les créneaux');
        setSlots([]);
        setOverview([]);
        return;
      }
      setSlots(data.slots || []);
      setOverview(data.overview || []);
      if ((data.slots || []).length === 0) {
        setError('Aucun créneau disponible ce jour-là');
      }
    } catch {
      setError('Erreur réseau — réessayez');
      setSlots([]);
      setOverview([]);
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  const handleDateChange = (dateStr: string) => {
    setDate(dateStr);
    // Changer de date invalide la sélection précédente
    setSelected(null);
    onSlotChange(null);
    if (dateStr) {
      fetchSlots(dateStr);
    } else {
      setSlots([]);
      setOverview([]);
    }
  };

  const handleSlotClick = async (slot: { start: string; end: string }) => {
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
      const selection: SelectedSlot = {
        start: slot.start,
        end: slot.end,
        lockId: data.lockId,
        date,
      };
      setSelected(selection);
      onSlotChange(selection);
    } catch {
      setError('Erreur réseau — réessayez');
    } finally {
      setLocking(false);
    }
  };

  const handleClear = () => {
    setSelected(null);
    onSlotChange(null);
  };

  return (
    <div className="space-y-4">
      {/* Date */}
      <div className="space-y-2">
        <label htmlFor="slot-date" className="text-sm font-bold text-slate-900 uppercase tracking-wider ml-1 flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          Choisir votre créneau
        </label>
        <input
          id="slot-date"
          type="date"
          min={minDate}
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
          className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-5 text-slate-900 text-lg font-bold focus:outline-none focus:border-slate-300 focus:bg-white transition-all shadow-sm"
        />
      </div>

      {/* Créneaux — vue type Doctolib (libres / réservés / indisponibles) */}
      {date && (
        <div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-slate-500 font-bold">
              <Loader2 className="w-5 h-5 animate-spin" />
              Chargement des créneaux...
            </div>
          ) : overview.length === 0 && error ? (
            <p className="text-center py-4 text-amber-600 text-sm font-bold bg-amber-50 border border-amber-200 rounded-xl px-4">
              {error}
            </p>
          ) : overview.length === 0 ? (
            <p className="text-center py-4 text-slate-400 text-sm font-bold bg-slate-50 border border-slate-200 rounded-xl px-4">
              Aucun créneau ce jour-là
            </p>
          ) : (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {overview.map((slot) => {
                  const isSelected = selected?.start === slot.start;

                  // Réservé : visible mais non cliquable (grisé, barré)
                  if (slot.status === 'booked') {
                    return (
                      <div
                        key={slot.start}
                        className="flex flex-col items-center justify-center gap-0.5 py-2.5 px-2 rounded-xl text-sm font-black border-2 bg-slate-100 border-slate-200 text-slate-400 line-through select-none"
                        title="Déjà réservé"
                      >
                        {formatSlotTime(slot.start)}
                      </div>
                    );
                  }

                  // Indisponible : atténué, non cliquable
                  if (slot.status === 'unavailable') {
                    return (
                      <div
                        key={slot.start}
                        className="flex items-center justify-center py-2.5 px-2 rounded-xl text-xs font-bold text-slate-300 select-none"
                      >
                        {formatSlotTime(slot.start)}
                      </div>
                    );
                  }

                  // Disponible : cliquable
                  const remaining = slot.remaining ?? 1;
                  return (
                    <button
                      key={slot.start}
                      type="button"
                      disabled={locking}
                      onClick={() => handleSlotClick(slot)}
                      className={`flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-xl text-sm font-black border-2 transition-all ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900 shadow-lg'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                      } disabled:opacity-50`}
                    >
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatSlotTime(slot.start)}
                      </span>
                      {remaining > 1 && (
                        <span className={`text-[9px] font-bold ${isSelected ? 'text-slate-200' : 'text-emerald-600'}`}>
                          {remaining} places
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Légende */}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-[11px] font-bold text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border-2 border-slate-300 bg-white inline-block" />
                  Disponible
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-slate-200 inline-block" />
                  Réservé
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-transparent border border-dashed border-slate-300 inline-block" />
                  Indisponible
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Sélection active */}
      {selected && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border-2 border-emerald-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <Check className="w-5 h-5 shrink-0" />
            <div className="text-sm font-bold leading-tight">
              Créneau verrouillé : {formatSlotTime(selected.start)} – {formatSlotTime(selected.end)}
              <span className="block text-xs font-medium text-emerald-600 mt-0.5">
                Le {new Date(selected.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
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
