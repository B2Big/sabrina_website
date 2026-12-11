'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Loader2, ChevronLeft, ChevronRight, Lock, Calendar } from 'lucide-react';
import {
  dispoGetData,
  dispoToggleHour,
  dispoCloseDay,
  dispoRemoveUnavailability,
} from '@/app/dispo/dispo-actions';

const HOURS = ['08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'];
const MORNING = ['08', '09', '10', '11', '12'];
const AFTERNOON = ['13', '14', '15', '16', '17', '18', '19'];

type ReservationInfo = {
  id: string;
  startAt: string | null;
  endAt: string | null;
  customerName: string;
  customerPhone: string;
  serviceTitle: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  message: string | null;
};

const DAY_LABELS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

function parisDateKey(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
}

function todayStart(): Date {
  const now = new Date();
  const key = parisDateKey(now);
  return new Date(`${key}T00:00:00`);
}

export function DispoManager({ token }: { token: string }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [proposed, setProposed] = useState<Record<string, Set<string>>>({});
  const [booked, setBooked] = useState<Record<string, Set<string>>>({});
  const [reservationByCell, setReservationByCell] = useState<Record<string, ReservationInfo>>({});
  const [selectedReservation, setSelectedReservation] = useState<ReservationInfo | null>(null);
  const [closedDays, setClosedDays] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const days = useMemo(() => {
    const start = todayStart();
    start.setDate(start.getDate() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return parisDateKey(d);
    });
  }, [weekOffset]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dispoGetData(token);

      // Heures proposées par jour
      const prop: Record<string, Set<string>> = {};
      for (const s of data.availabilitySlots) {
        const key = parisDateKey(new Date(s.startAt));
        const hour = new Date(s.startAt).toLocaleTimeString('fr-FR', {
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Paris',
        }).slice(0, 2);
        if (!prop[key]) prop[key] = new Set();
        prop[key].add(hour);
      }
      setProposed(prop);

      // Heures réservées par jour (verrouillées) + réservation liée à chaque case
      const bk: Record<string, Set<string>> = {};
      const byCell: Record<string, ReservationInfo> = {};
      for (const r of data.reservations) {
        if (!r.startAt) continue;
        const start = new Date(r.startAt);
        const end = new Date(r.endAt || r.startAt);
        const key = parisDateKey(start);
        const startH = start.toLocaleTimeString('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).slice(0, 2);
        const endH = end.toLocaleTimeString('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).slice(0, 2);
        if (!bk[key]) bk[key] = new Set();
        const startIdx = Math.max(HOURS.indexOf(startH), 0);
        const endIdx = Math.min(HOURS.indexOf(endH), HOURS.length);
        for (let i = startIdx; i < endIdx; i++) {
          bk[key].add(HOURS[i]);
          byCell[`${key}-${HOURS[i]}`] = r as ReservationInfo;
        }
      }
      setBooked(bk);
      setReservationByCell(byCell);

      // Jours fermés (indispo large)
      const closed = new Set<string>();
      for (const u of data.unavailabilities) {
        const key = parisDateKey(new Date(u.startAt));
        closed.add(key);
      }
      setClosedDays(closed);
    } catch {
      setError('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (day: string, hour: string) => {
    const key = `${day}-${hour}`;
    if (pending) return;
    setPending(key);
    setError(null);
    setNotice(null);
    try {
      const result = await dispoToggleHour(token, day, hour);
      if (!result.success) {
        setError(result.error || 'Erreur');
      } else {
        setProposed((prev) => {
          const set = new Set(prev[day] ?? []);
          if (result.state === 'added') set.add(hour);
          else set.delete(hour);
          return { ...prev, [day]: set };
        });
      }
    } catch {
      setError('Erreur réseau');
    } finally {
      setPending(null);
    }
  };

  const batch = async (day: string, hours: string[], enable: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const current = proposed[day] ?? new Set<string>();
      for (const h of hours) {
        const isProposed = current.has(h);
        if (enable && !isProposed) await dispoToggleHour(token, day, h);
        if (!enable && isProposed) await dispoToggleHour(token, day, h);
      }
      await load();
      setNotice(enable ? 'Créneaux proposés ✅' : 'Créneaux retirés ✅');
    } catch {
      setError('Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const closeDay = async (day: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await dispoCloseDay(token, day);
    if (!result.success) setError(result.error || 'Erreur');
    else setNotice('Journée fermée ✅');
    setBusy(false);
    await load();
  };

  const reopenDay = async () => {
    if (busy) return;
    setBusy(true);
    // Retirer toutes les indispos des jours affichés
    try {
      const data = await dispoGetData(token);
      for (const u of data.unavailabilities) {
        const key = parisDateKey(new Date(u.startAt));
        if (days.includes(key)) {
          await dispoRemoveUnavailability(token, u.id);
        }
      }
      await load();
      setNotice('Journée rouverte ✅');
    } catch {
      setError('Erreur');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-training" />
      </div>
    );
  }

  const weekLabel = (() => {
    const first = new Date(`${days[0]}T00:00:00`);
    const last = new Date(`${days[6]}T00:00:00`);
    return `${first.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${last.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`;
  })();

  return (
    <div className="min-h-screen paper-texture bg-[#FFFBF5]">
      <div className="max-w-4xl mx-auto px-3 py-6 space-y-6">
        {/* Header */}
        <header className="text-center">
          <h1 className="text-3xl font-black tracking-tighter text-slate-900">
            Mes <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-cyan-300 to-mint-300">disponibilités</span>
          </h1>
          <p className="text-slate-500 font-medium mt-1 text-sm">
            Touchez une case pour proposer ou retirer une heure. Les cases rouges sont déjà réservées.
          </p>
        </header>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm font-bold text-center">{error}</div>
        )}
        {notice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-sm font-bold text-center">{notice}</div>
        )}

        {/* Navigation semaine */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setWeekOffset((w) => w - 1)}
            disabled={weekOffset <= 0 || busy}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border-2 border-slate-200 text-slate-600 disabled:opacity-30"
            aria-label="Semaine précédente"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-black text-slate-900 text-sm md:text-base">{weekLabel}</span>
          <button
            onClick={() => setWeekOffset((w) => w + 1)}
            disabled={busy}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border-2 border-slate-200 text-slate-600"
            aria-label="Semaine suivante"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Grille semaine */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[560px]">
            {/* En-têtes jours */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {days.map((day) => {
                const d = new Date(`${day}T00:00:00`);
                const isToday = day === parisDateKey(new Date());
                return (
                  <div key={day} className="text-center">
                    <div className={`text-[10px] font-black uppercase ${isToday ? 'text-training' : 'text-slate-400'}`}>
                      {DAY_LABELS[d.getDay()]}
                    </div>
                    <div className={`text-base font-black ${isToday ? 'text-training' : 'text-slate-800'}`}>
                      {d.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Lignes d'heures */}
            {HOURS.map((hour) => {
              const hourLabel = `${parseInt(hour, 10)}h`;
              return (
              <div key={hour} className="grid grid-cols-7 gap-1 mb-1">
                {days.map((day) => {
                  const isProposed = proposed[day]?.has(hour) ?? false;
                  const isBooked = booked[day]?.has(hour) ?? false;
                  const isClosed = closedDays.has(day);
                  const isPending = pending === `${day}-${hour}`;

                  if (isBooked) {
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedReservation(reservationByCell[`${day}-${hour}`] ?? null)}
                        className="min-h-[40px] rounded-md bg-rose-100 border border-rose-200 flex items-center justify-center text-[11px] font-black text-rose-500 select-none active:scale-95 transition-all"
                        title="Voir la fiche"
                      >
                        {hourLabel}
                      </button>
                    );
                  }
                  if (isClosed) {
                    return (
                      <div
                        key={day}
                        className="min-h-[40px] rounded-md bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-300 select-none"
                      >
                        {hourLabel}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isPending || busy}
                      onClick={() => toggle(day, hour)}
                      className={`min-h-[40px] rounded-md border-2 text-[11px] font-black transition-all active:scale-95 ${
                        isProposed
                          ? 'bg-training text-white border-training shadow-sm'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-training'
                      } ${isPending ? 'opacity-40' : ''}`}
                    >
                      {hourLabel}
                    </button>
                  );
                })}
              </div>
              );
            })}

            {/* Ligne heure + boutons groupés */}
            <div className="grid grid-cols-7 gap-1 mt-1">
              {days.map((day) => {
                const isClosed = closedDays.has(day);
                return (
                  <div key={day} className="flex flex-col gap-1">
                    {isClosed ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={reopenDay}
                        className="min-h-[36px] rounded-md bg-amber-100 border border-amber-200 text-[9px] font-black text-amber-700 active:scale-95"
                      >
                        Rouvrir
                      </button>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => batch(day, MORNING, true)}
                            className="min-h-[32px] rounded-md bg-emerald-50 border border-emerald-200 text-[9px] font-black text-emerald-700 active:scale-95"
                          >
                            Matin
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => batch(day, AFTERNOON, true)}
                            className="min-h-[32px] rounded-md bg-emerald-50 border border-emerald-200 text-[9px] font-black text-emerald-700 active:scale-95"
                          >
                            A.-midi
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => batch(day, HOURS, true)}
                            className="min-h-[32px] rounded-md bg-slate-900 text-white text-[9px] font-black active:scale-95"
                          >
                            Journée
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => batch(day, HOURS, false)}
                            className="min-h-[32px] rounded-md bg-white border border-slate-200 text-[9px] font-black text-slate-500 active:scale-95"
                          >
                            Vider
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => closeDay(day)}
                          className="min-h-[32px] rounded-md bg-white border border-rose-200 text-[9px] font-black text-rose-400 active:scale-95"
                        >
                          Fermer
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Légende */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-training inline-block" />
            Proposé (heure affichée)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-white border-2 border-slate-200 inline-block" />
            Non proposé
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-rose-100 border border-rose-200 inline-block" />
            Réservé
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-slate-100 inline-block" />
            Fermé
          </span>
        </div>

        <p className="text-center text-[11px] text-slate-400 font-medium">
          Un créneau proposé = 1 heure. Les clientes ne voient que les heures que vous proposez.
        </p>

        {/* Fiche cliente (tap sur une case réservée) */}
        {selectedReservation && (
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
            onClick={() => setSelectedReservation(null)}
          >
            <div
              className="w-full max-w-lg bg-white rounded-t-3xl p-6 shadow-2xl space-y-4 animate-in slide-in-from-bottom-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900">Fiche réservation</h2>
                <button
                  type="button"
                  onClick={() => setSelectedReservation(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-500 font-black"
                  aria-label="Fermer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-900 text-lg">{selectedReservation.customerName}</p>
                    <p className="text-sm font-bold text-slate-500">
                      {selectedReservation.startAt
                        ? new Date(selectedReservation.startAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }) +
                          ' · ' +
                          new Date(selectedReservation.startAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
                        : ''}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-full text-xs font-black shrink-0 ${
                      selectedReservation.status === 'paye_confirme'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {selectedReservation.status === 'paye_confirme'
                      ? 'Payée ✓'
                      : selectedReservation.paymentMethod === 'stripe'
                        ? 'Paiement en attente'
                        : 'Sur place'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase">Prestation</p>
                    <p className="font-bold text-slate-800">{selectedReservation.serviceTitle}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-black text-slate-400 uppercase">Montant</p>
                      <p className="font-black text-slate-900">{selectedReservation.totalAmount} €</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-black text-slate-400 uppercase">Téléphone</p>
                      <p className="font-bold text-slate-800">{selectedReservation.customerPhone}</p>
                    </div>
                  </div>
                  {selectedReservation.message && (
                    <div>
                      <p className="text-[11px] font-black text-slate-400 uppercase">Infos santé / besoins</p>
                      <p className="text-sm font-medium text-slate-700">{selectedReservation.message}</p>
                    </div>
                  )}
                </div>

                <a
                  href={`tel:${selectedReservation.customerPhone.replace(/\s/g, '')}`}
                  className="flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-emerald-500 text-white font-black text-lg shadow-xl shadow-emerald-200 hover:bg-emerald-600 transition-colors"
                >
                  📞 Appeler {selectedReservation.customerName.split(' ')[0]}
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
