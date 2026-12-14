'use client';

import { useState, useEffect, useCallback } from 'react';
import { Phone, X, Loader2, Calendar, Clock, ShieldAlert, Ban, CheckCircle2, RefreshCw, Link2, Unlink, Plus } from 'lucide-react';
import {
  getBookingData,
  addUnavailability,
  removeUnavailability,
  saveAvailabilityRule,
  cancelReservation,
  addAvailabilitySlot,
  removeAvailabilitySlot,
} from '@/app/admin/actions';

type BookingReservation = {
  id: string;
  status: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  message?: string | null;
  serviceTitle: string;
  totalAmount: number;
  paymentMethod: string;
  startAt: string | null;
  endAt: string | null;
};

type BookingUnavailability = {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
};

type BookingRule = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  bufferMinutes: number;
  isActive: boolean;
};

const DAY_LABELS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const DAY_LABELS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function dayKeyOf(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
}

function dayLabelOf(date: Date): string {
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
}

function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  paye_confirme: { label: 'Payée ✓', className: 'bg-emerald-100 text-emerald-800' },
  attente_paiement_sur_place: { label: 'Sur place', className: 'bg-amber-100 text-amber-800' },
  en_attente: { label: 'En attente', className: 'bg-slate-100 text-slate-700' },
  termine: { label: 'Terminée', className: 'bg-slate-100 text-slate-600' },
};

export function BookingManager() {
  const [reservations, setReservations] = useState<BookingReservation[]>([]);
  const [unavailabilities, setUnavailabilities] = useState<BookingUnavailability[]>([]);
  const [rules, setRules] = useState<BookingRule[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<{ id: string; startAt: string; endAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dayOffset, setDayOffset] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [calendarEmail, setCalendarEmail] = useState<string | null>(null);
  const [calendarBusy, setCalendarBusy] = useState(false);

  // Formulaire "Proposer un créneau"
  const [slotDate, setSlotDate] = useState('');
  const [slotStartTime, setSlotStartTime] = useState('09:00');
  const [slotEndTime, setSlotEndTime] = useState('10:00');

  const loadCalendarStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/google-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status' }),
      });
      const data = await res.json();
      setCalendarConnected(data.connected);
      setCalendarEmail(data.email ?? null);
    } catch {
      // silencieux : l'intégration est simplement considérée non connectée
    }
  }, []);

  const syncCalendar = async () => {
    setCalendarBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/google-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Synchronisation échouée');
      } else {
        await load();
      }
    } catch {
      setError('Synchronisation échouée');
    } finally {
      setCalendarBusy(false);
    }
  };

  const disconnectCalendar = async () => {
    setCalendarBusy(true);
    try {
      await fetch('/api/admin/google-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' }),
      });
      await loadCalendarStatus();
    } finally {
      setCalendarBusy(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getBookingData();
      setReservations(data.reservations);
      setUnavailabilities(data.unavailabilities);
      setRules(data.rules);
      setAvailabilitySlots(data.availabilitySlots ?? []);
    } catch (e) {
      setError('Impossible de charger les réservations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadCalendarStatus();
  }, [load, loadCalendarStatus]);

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + dayOffset);
  const targetKey = dayKeyOf(targetDate);

  const dayReservations = reservations
    .filter((r) => r.startAt && dayKeyOf(new Date(r.startAt)) === targetKey)
    .sort((a, b) => new Date(a.startAt!).getTime() - new Date(b.startAt!).getTime());
  const dayUnavailabilities = unavailabilities.filter(
    (u) => dayKeyOf(new Date(u.startAt)) === targetKey || dayKeyOf(new Date(u.endAt)) === targetKey
  );

  const blockRange = async (label: string, startTime: string, endTime: string) => {
    setBusy(label);
    setError(null);
    try {
      const start = new Date(`${targetKey}T${startTime}:00`);
      const end = new Date(`${targetKey}T${endTime}:00`);
      const result = await addUnavailability({
        start: start.toISOString(),
        end: end.toISOString(),
        reason: `${label} bloquée`,
      });
      if (!result.success) {
        setError(result.error || 'Erreur lors du blocage');
      }
      await load();
    } finally {
      setBusy(null);
    }
  };

  const unblock = async (id: string) => {
    setBusy(id);
    await removeUnavailability(id);
    await load();
    setBusy(null);
  };

  const proposeSlot = async () => {
    if (!slotDate || !slotStartTime || !slotEndTime) {
      setError('Renseignez la date et les heures du créneau');
      return;
    }
    const start = new Date(`${slotDate}T${slotStartTime}:00`);
    const end = new Date(`${slotDate}T${slotEndTime}:00`);
    if (end.getTime() <= start.getTime()) {
      setError('L\'heure de fin doit être après l\'heure de début');
      return;
    }
    setBusy('propose-slot');
    setError(null);
    const result = await addAvailabilitySlot({ start: start.toISOString(), end: end.toISOString() });
    if (!result.success) {
      setError(result.error || 'Erreur lors de l\'ajout du créneau');
    } else {
      setSlotDate('');
    }
    setBusy(null);
    await load();
  };

  const removeSlot = async (id: string) => {
    setBusy(id);
    await removeAvailabilitySlot(id);
    await load();
    setBusy(null);
  };

  const cancel = async (id: string) => {
    if (!window.confirm('Annuler cette réservation ? Le créneau sera libéré.')) return;
    setBusy(id);
    const result = await cancelReservation(id);
    if (!result.success) setError(result.error || 'Erreur annulation');
    await load();
    setBusy(null);
  };

  const saveRule = async (dayOfWeek: number, startTime: string, endTime: string) => {
    setBusy(`rule-${dayOfWeek}`);
    setError(null);
    const result = await saveAvailabilityRule({ dayOfWeek, startTime, endTime, bufferMinutes: 0 });
    if (!result.success) setError(result.error || 'Erreur enregistrement');
    await load();
    setBusy(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-slate-500 font-bold">
        <Loader2 className="w-6 h-6 animate-spin" />
        Chargement des réservations...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-bold flex items-center justify-between gap-2">
          {error}
          <button onClick={load} className="text-xs underline shrink-0">Réessayer</button>
        </div>
      )}

      {/* ==== 0. GOOGLE CALENDAR ==== */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-500" />
            <div>
              <p className="font-black text-slate-900 text-sm">Google Calendar</p>
              <p className="text-xs text-slate-500 font-medium">
                {calendarConnected
                  ? `Connecté : ${calendarEmail ?? 'agenda'}. Les RDV indisponibles masquent les créneaux.`
                  : 'Non connecté. Connectez l\'agenda de Sabrina pour bloquer automatiquement ses indispos.'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {calendarConnected ? (
              <>
                <button
                  onClick={syncCalendar}
                  disabled={calendarBusy}
                  className="flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-blue-500 text-white font-bold text-xs hover:bg-blue-600 disabled:opacity-50"
                >
                  {calendarBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Synchroniser
                </button>
                <button
                  onClick={disconnectCalendar}
                  disabled={calendarBusy}
                  className="flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white text-slate-500 font-bold text-xs border border-slate-200 hover:bg-slate-100 disabled:opacity-50"
                >
                  <Unlink className="w-4 h-4" />
                  Déconnecter
                </button>
              </>
            ) : (
              <a
                href="/api/admin/google-calendar/auth"
                className="flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-blue-500 text-white font-bold text-xs hover:bg-blue-600"
              >
                <Link2 className="w-4 h-4" />
                Connecter
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ==== 1. SÉLECTEUR DE JOUR ==== */}
      <div>
        <h3 className="font-black text-slate-900 mb-3 flex items-center gap-2 text-base">
          <Calendar className="w-5 h-5 text-blue-500 shrink-0" />
          Planning — {dayLabelOf(targetDate)}
        </h3>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
            const d = new Date();
            d.setDate(d.getDate() + offset);
            const dKey = dayKeyOf(d);
            const count = reservations.filter((r) => r.startAt && dayKeyOf(new Date(r.startAt)) === dKey).length;
            return (
              <button
                key={offset}
                onClick={() => setDayOffset(offset)}
                className={`relative min-w-[64px] min-h-[64px] px-3 py-3 rounded-xl text-center transition-all border-2 ${
                  dayOffset === offset
                    ? 'bg-slate-900 text-white border-slate-900 shadow-lg'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                <span className="block text-[10px] font-bold uppercase">{offset === 0 ? "Auj." : DAY_LABELS_SHORT[d.getDay()]}</span>
                <span className="block text-lg font-black leading-tight">{d.getDate()}</span>
                {count > 0 && (
                  <span
                    className={`absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center ${
                      dayOffset === offset ? 'bg-white text-slate-900' : 'bg-emerald-500 text-white'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==== 2. RÉSERVATIONS DU JOUR ==== */}
      <div>
        <h4 className="font-black text-slate-900 mb-3">Réservations du jour ({dayReservations.length})</h4>
        {dayReservations.length === 0 ? (
          <p className="text-slate-400 text-sm font-medium bg-white border border-slate-200 rounded-xl p-4 text-center">
            Aucune réservation ce jour-là.
          </p>
        ) : (
          <div className="space-y-3">
            {dayReservations.map((r) => {
              const status = STATUS_LABELS[r.status] ?? { label: r.status, className: 'bg-slate-100 text-slate-700' };
              return (
                <div key={r.id} className="bg-white border-2 border-slate-200 rounded-2xl p-4 shadow-sm">
                  {/* En-tête : heure plage + statut */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xl font-black text-slate-900 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {r.startAt ? timeOf(r.startAt) : '—'}
                      {r.endAt ? ` – ${timeOf(r.endAt)}` : ''}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${status.className}`}>
                      {status.label}
                    </span>
                  </div>

                  {/* Infos client */}
                  <p className="font-black text-slate-900 text-lg mt-2 leading-tight">{r.customerName}</p>
                  <p className="text-sm text-slate-600 font-medium mt-0.5">{r.serviceTitle}</p>
                  <p className="text-sm font-black text-slate-700 mt-1">
                    {r.totalAmount} € · {r.paymentMethod === 'stripe' ? 'payé en ligne' : 'paiement sur place'}
                  </p>

                  {/* Notes besoins / santé / objectifs — affichage immédiat */}
                  {r.message && r.message.trim() && (
                    <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-amber-700 mb-1">
                        Besoins / santé / objectifs
                      </p>
                      <p className="text-sm text-amber-900 font-medium whitespace-pre-wrap leading-relaxed">
                        {r.message.trim()}
                      </p>
                    </div>
                  )}

                  {/* Actions rapides : 2 boutons larges (44px+) */}
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <a
                      href={`tel:${r.customerPhone.replace(/[^0-9+]/g, '')}`}
                      className="flex items-center justify-center gap-1.5 min-h-[48px] px-3 rounded-xl bg-emerald-500 text-white font-black text-sm shadow-lg shadow-emerald-200 hover:bg-emerald-600 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Appeler
                    </a>
                    <button
                      onClick={() => cancel(r.id)}
                      disabled={busy === r.id}
                      className="flex items-center justify-center gap-1.5 min-h-[48px] px-3 rounded-xl bg-red-50 text-red-600 font-bold text-sm border border-red-200 hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {busy === r.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                      Annuler
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==== 3. BLOCAGE RAPIDE ==== */}
      <div>
        <h4 className="font-black text-slate-900 mb-3 flex items-center gap-2">
          <Ban className="w-5 h-5 text-rose-500" />
          Bloquer une plage (1 tap)
        </h4>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => blockRange('Matin', '08:00', '13:00')}
            disabled={busy !== null}
            className="min-h-[56px] rounded-xl bg-rose-500 text-white font-black shadow-lg shadow-rose-200 hover:bg-rose-600 transition-colors disabled:opacity-50 text-sm leading-tight"
          >
            {busy === 'Matin' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : <>Matin<br />8h–13h</>}
          </button>
          <button
            onClick={() => blockRange('Après-midi', '13:00', '20:00')}
            disabled={busy !== null}
            className="min-h-[56px] rounded-xl bg-rose-500 text-white font-black shadow-lg shadow-rose-200 hover:bg-rose-600 transition-colors disabled:opacity-50 text-sm leading-tight"
          >
            {busy === 'Après-midi' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : <>Après-midi<br />13h–20h</>}
          </button>
          <button
            onClick={() => blockRange('Journée', '08:00', '20:00')}
            disabled={busy !== null}
            className="min-h-[56px] rounded-xl bg-slate-900 text-white font-black shadow-lg hover:bg-slate-800 transition-colors disabled:opacity-50 text-sm leading-tight"
          >
            {busy === 'Journée' ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : <>Journée<br />complète</>}
          </button>
        </div>
        {dayUnavailabilities.length > 0 && (
          <div className="mt-3 space-y-2">
            {dayUnavailabilities.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 text-slate-600 text-sm font-bold">
                  <Clock className="w-4 h-4 text-slate-400" />
                  {timeOf(u.startAt)} – {timeOf(u.endAt)}
                  <span className="text-slate-400 font-medium">· {u.reason || 'Bloqué'}</span>
                </div>
                <button
                  onClick={() => unblock(u.id)}
                  disabled={busy === u.id}
                  className="flex items-center gap-1 min-h-[44px] px-3 rounded-lg text-emerald-600 font-bold text-sm hover:bg-emerald-50 disabled:opacity-50"
                >
                  {busy === u.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Libérer
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==== 3b. PROPOSER UN CRÉNEAU (dispo à la demande) ==== */}
      <div>
        <h4 className="font-black text-slate-900 mb-3 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-emerald-500" />
          Proposer un créneau
        </h4>
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={slotDate}
              min={new Date().toLocaleDateString('en-CA')}
              onChange={(e) => setSlotDate(e.target.value)}
              className="min-h-[44px] px-2 rounded-lg border-2 border-slate-200 text-sm font-bold text-slate-700 col-span-3 sm:col-span-1"
            />
            <input
              type="time"
              value={slotStartTime}
              onChange={(e) => setSlotStartTime(e.target.value)}
              className="min-h-[44px] px-2 rounded-lg border-2 border-slate-200 text-sm font-bold text-slate-700"
            />
            <input
              type="time"
              value={slotEndTime}
              onChange={(e) => setSlotEndTime(e.target.value)}
              className="min-h-[44px] px-2 rounded-lg border-2 border-slate-200 text-sm font-bold text-slate-700"
            />
          </div>
          <button
            onClick={proposeSlot}
            disabled={busy === 'propose-slot'}
            className="w-full flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-emerald-500 text-white font-black shadow-lg shadow-emerald-200 hover:bg-emerald-600 disabled:opacity-50"
          >
            {busy === 'propose-slot' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            Proposer ce créneau aux clientes
          </button>
          <p className="text-[11px] text-slate-400 font-medium">
            Quand des créneaux sont proposés pour un jour, seuls ces créneaux sont réservables (les horaires hebdo de ce jour sont ignorés).
          </p>
        </div>

        {availabilitySlots.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-black text-slate-500 uppercase tracking-wide">Créneaux proposés à venir</p>
            {availabilitySlots.slice(0, 12).map((slot) => (
              <div key={slot.id} className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 text-slate-700 text-sm font-bold">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  {new Date(slot.startAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })}
                  {' '}
                  {timeOf(slot.startAt)} – {timeOf(slot.endAt)}
                </div>
                <button
                  onClick={() => removeSlot(slot.id)}
                  disabled={busy === slot.id}
                  className="flex items-center gap-1 min-h-[44px] px-3 rounded-lg text-slate-500 font-bold text-sm hover:bg-emerald-100 disabled:opacity-50"
                >
                  {busy === slot.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                  Retirer
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==== 4. HORAIRES RÉCURRENTS ==== */}
      <div>
        <h4 className="font-black text-slate-900 mb-3 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-500" />
          Horaires hebdomadaires
        </h4>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 0].map((dayOfWeek) => {
            const rule = rules.find((r) => r.dayOfWeek === dayOfWeek);
            const startTime = rule?.startTime ?? (dayOfWeek === 6 ? '09:00' : dayOfWeek === 0 ? '' : '08:00');
            const endTime = rule?.endTime ?? (dayOfWeek === 6 ? '18:00' : dayOfWeek === 0 ? '' : '20:00');
            const isClosed = dayOfWeek === 0 && !rule;
            return (
              <div key={dayOfWeek} className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5">
                <span className="w-12 text-sm font-black text-slate-700 shrink-0">{DAY_LABELS[dayOfWeek].slice(0, 3)}</span>
                {isClosed ? (
                  <span className="text-sm text-slate-400 font-bold flex-1">Fermé</span>
                ) : (
                  <>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => {
                        const value = e.target.value;
                        setRules((prev) => prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, startTime: value } : r)));
                      }}
                      className="min-h-[44px] px-2 rounded-lg border-2 border-slate-200 text-sm font-bold text-slate-700 w-24"
                    />
                    <span className="text-slate-400">→</span>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => {
                        const value = e.target.value;
                        setRules((prev) => prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, endTime: value } : r)));
                      }}
                      className="min-h-[44px] px-2 rounded-lg border-2 border-slate-200 text-sm font-bold text-slate-700 w-24"
                    />
                    <button
                      onClick={() => {
                        const current = rules.find((r) => r.dayOfWeek === dayOfWeek);
                        saveRule(dayOfWeek, current?.startTime ?? startTime, current?.endTime ?? endTime);
                      }}
                      disabled={busy === `rule-${dayOfWeek}`}
                      className="ml-auto flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-blue-500 text-white font-bold text-xs hover:bg-blue-600 disabled:opacity-50"
                    >
                      {busy === `rule-${dayOfWeek}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      Enregistrer
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400 font-medium mt-2">
          Ces horaires déterminent les créneaux proposés aux clients. Le dimanche est fermé par défaut.
        </p>
      </div>
    </div>
  );
}
