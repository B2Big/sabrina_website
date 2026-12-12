'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  dispoGetData,
  dispoToggleHour,
  dispoSetHours,
  dispoCloseDay,
  dispoRemoveUnavailability,
  dispoCancelReservation,
  dispoRefundReservation,
  dispoAddClass,
  dispoRemoveSlot,
  dispoSetBookingOpen,
  dispoClearAllSlots,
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

type ServiceItem = { id: string; title: string; category: string };

type SlotMeta = {
  category: string | null;
  capacity: number;
  label: string | null;
  serviceId: string | null;
};

type ClassSlot = {
  id: string;
  day: string; // YYYY-MM-DD (Paris)
  startHM: string; // HH:MM (Paris)
  endHM: string; // HH:MM (Paris)
  label: string | null;
  coach: string | null;
  capacity: number;
  category: string | null;
};

type BadgeMode = 'none' | 'service' | 'custom';

const DAY_LABELS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

function parisDateKey(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
}

function todayStart(): Date {
  const now = new Date();
  const key = parisDateKey(now);
  return new Date(`${key}T00:00:00`);
}

// Couleur d'un service : Coaching = bleu, tout le reste = rose (soins)
function colorOfCategory(category: string | null | undefined): 'Coaching' | 'Massages' | null {
  if (!category) return null;
  return category === 'Coaching' ? 'Coaching' : 'Massages';
}

export function DispoManager({ token }: { token: string }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [proposed, setProposed] = useState<Record<string, Set<string>>>({});
  const [slotMeta, setSlotMeta] = useState<Record<string, SlotMeta>>({});
  const [booked, setBooked] = useState<Record<string, Set<string>>>({});
  const [reservationByCell, setReservationByCell] = useState<Record<string, ReservationInfo>>({});
  const [selectedReservation, setSelectedReservation] = useState<ReservationInfo | null>(null);
  const [closedDays, setClosedDays] = useState<Set<string>>(new Set());
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingCells, setPendingCells] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sélection du badge / type de créneau
  const [badgeMode, setBadgeMode] = useState<BadgeMode>('none');
  const [badgeServiceId, setBadgeServiceId] = useState<string>('');
  const [badgeLabel, setBadgeLabel] = useState('');
  const [slotCategory, setSlotCategory] = useState<'Coaching' | 'Massages' | null>(null);
  const [slotCapacity, setSlotCapacity] = useState(1);

  // Planning des cours (vue par jour, horaires libres + coach)
  const [allSlots, setAllSlots] = useState<ClassSlot[]>([]);
  // Formulaire "ajouter un cours"
  const [showAddClass, setShowAddClass] = useState(false);
  const [classDate, setClassDate] = useState('');
  const [classStart, setClassStart] = useState('09:15');
  const [classEnd, setClassEnd] = useState('10:15');
  const [className, setClassName] = useState('');
  const [classCoach, setClassCoach] = useState('Sabrina');
  const [classCapacity, setClassCapacity] = useState(6);
  const [classCategory, setClassCategory] = useState<'Coaching' | 'Massages' | null>('Coaching');
  const [classRepeat, setClassRepeat] = useState(1);
  const [classServiceId, setClassServiceId] = useState('');
  const [activeTab, setActiveTab] = useState<'calendar' | 'classes'>('calendar');
  const [bookingClosed, setBookingClosed] = useState(false);

  const days = useMemo(() => {
    const start = todayStart();
    start.setDate(start.getDate() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return parisDateKey(d);
    });
  }, [weekOffset]);

  // Calcule le type à appliquer aux nouveaux créneaux, selon la sélection courante
  const currentBadge = useCallback((): { category: string | null; label: string | null; serviceId: string | null } => {
    const svc = services.find((s) => s.id === badgeServiceId) || null;
    if (badgeMode === 'service' && svc) {
      return { category: colorOfCategory(svc.category), label: svc.title, serviceId: svc.id };
    }
    if (badgeMode === 'custom') {
      return { category: slotCategory, label: badgeLabel.trim() || null, serviceId: null };
    }
    return { category: slotCategory, label: null, serviceId: null };
  }, [badgeMode, badgeServiceId, badgeLabel, slotCategory, services]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await dispoGetData(token);
      setServices(data.services || []);
      setBookingClosed(!!data.bookingClosed);

      // Heures proposées par jour
      const prop: Record<string, Set<string>> = {};
      const meta: Record<string, SlotMeta> = {};
      const list: ClassSlot[] = [];
      for (const s of data.availabilitySlots) {
        const startD = new Date(s.startAt);
        const endD = new Date(s.endAt);
        const key = parisDateKey(startD);
        const startHM = startD.toLocaleTimeString('fr-FR', {
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Paris',
        });
        const endHM = endD.toLocaleTimeString('fr-FR', {
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Paris',
        });
        const hour = startHM.slice(0, 2);
        if (s.kind === 'class') {
          // Cours collectif → uniquement le planning des cours
          list.push({
            id: s.id,
            day: key,
            startHM,
            endHM,
            label: s.label,
            coach: s.coach,
            capacity: s.capacity,
            category: s.category,
          });
        } else {
          // Créneau horaire → uniquement la grille du calendrier
          if (!prop[key]) prop[key] = new Set();
          prop[key].add(hour);
          meta[`${key}-${hour}`] = {
            category: s.category,
            capacity: s.capacity,
            label: s.label,
            serviceId: s.serviceId,
          };
        }
      }
      setProposed(prop);
      setSlotMeta(meta);
      setAllSlots(list);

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
      if (!silent) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // Messages flottants (toasts) : ne déplacent jamais la grille
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);
  useEffect(() => {
    if (notice) toast.success(notice);
  }, [notice]);

  const toggle = async (day: string, hour: string) => {
    const key = `${day}-${hour}`;
    if (pendingCells.has(key)) return; // la case en cours est déjà traitée (empêche le double-tap)
    const wasProposed = proposed[day]?.has(hour) ?? false;
    const badge = currentBadge();

    // 1. Mise à jour INSTANTANÉE de la case (optimistic) — le tap répond immédiatement
    const applyLocal = (state: 'added' | 'removed') => {
      setProposed((prev) => {
        const set = new Set(prev[day] ?? []);
        if (state === 'added') set.add(hour);
        else set.delete(hour);
        return { ...prev, [day]: set };
      });
      setSlotMeta((prev) => {
        const next = { ...prev };
        const metaKey = `${day}-${hour}`;
        if (state === 'added') next[metaKey] = { ...badge, capacity: slotCapacity };
        else delete next[metaKey];
        return next;
      });
    };
    applyLocal(wasProposed ? 'removed' : 'added');
    setPendingCells((prev) => new Set(prev).add(key));
    setError(null);
    setNotice(null);

    // 2. Enregistrement serveur en arrière-plan
    try {
      const result = await dispoToggleHour(token, day, hour, badge.category, slotCapacity, badge.label, badge.serviceId);
      if (!result.success) {
        // Revert si le serveur refuse
        applyLocal(wasProposed ? 'added' : 'removed');
        setError(result.error || 'Erreur');
      }
    } catch {
      applyLocal(wasProposed ? 'added' : 'removed');
      setError('Erreur réseau');
    } finally {
      setPendingCells((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const batch = async (day: string, hours: string[], enable: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const badge = currentBadge();

    // 1. Calculer les heures finales du jour et les appliquer LOCALEMENT (instantané)
    const current = proposed[day] ?? new Set<string>();
    const finalSet = new Set(current);
    for (const h of hours) {
      if (enable) finalSet.add(h);
      else finalSet.delete(h);
    }
    setProposed((prev) => ({ ...prev, [day]: finalSet }));
    setSlotMeta((prev) => {
      const next = { ...prev };
      for (const h of HOURS) {
        const metaKey = `${day}-${h}`;
        if (finalSet.has(h)) next[metaKey] = { ...badge, capacity: slotCapacity };
        else delete next[metaKey];
      }
      return next;
    });

    // 2. UN SEUL appel serveur pour tout le jour (zéro délai)
    try {
      const result = await dispoSetHours(token, day, Array.from(finalSet), badge.category, slotCapacity, badge.label, badge.serviceId);
      if (!result.success) setError(result.error || 'Erreur');
      else setNotice(enable ? 'Créneaux proposés ✅' : 'Créneaux retirés ✅');
    } catch {
      setError('Erreur réseau');
      await load(true); // resynchroniser en cas d'échec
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
    await load(true);
  };

  const reopenDay = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await dispoGetData(token);
      for (const u of data.unavailabilities) {
        const key = parisDateKey(new Date(u.startAt));
        if (days.includes(key)) {
          await dispoRemoveUnavailability(token, u.id);
        }
      }
      await load(true);
      setNotice('Journée rouverte ✅');
    } catch {
      setError('Erreur');
    } finally {
      setBusy(false);
    }
  };

  const submitClass = async () => {
    if (busy) return;
    if (!className.trim()) { setError('Nom du cours requis'); return; }
    if (!classDate) { setError('Choisissez une date'); return; }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await dispoAddClass(
        token, classDate, classStart, classEnd,
        className.trim(), classCoach, classCategory, classCapacity, classRepeat,
        classServiceId || null
      );
      if (!result.success) { setError(result.error || 'Erreur'); return; }
      const extra = result.skipped ? ` · ${result.skipped} ignoré(s) (réservé)` : '';
      setNotice(`Cours ajouté (${result.added} semaine${(result.added || 0) > 1 ? 's' : ''}) ✅${extra}`);
      setClassName('');
      await load(true);
    } catch {
      setError('Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const removeClass = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await dispoRemoveSlot(token, id);
      if (!r.success) setError('Impossible de supprimer ce créneau');
      else await load(true);
    } catch {
      setError('Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const toggleBooking = async (open: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await dispoSetBookingOpen(token, open);
      if (!r.success) {
        setError('Erreur lors du changement');
      } else {
        setBookingClosed(!open);
        setNotice(open ? 'Réservations ouvertes ✅' : 'Réservations fermées ✅');
      }
      await load(true);
    } catch {
      setError('Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    if (busy) return;
    if (!window.confirm('Supprimer TOUS les créneaux et cours à venir ? Les rendez-vous déjà réservés sont conservés.')) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await dispoClearAllSlots(token);
      if (!r.success) {
        setError('Erreur lors de la suppression');
      } else {
        setNotice(`Planning vidé : ${r.deleted} créneau(x)/cours supprimé(s)${r.kept ? `, ${r.kept} conservé(s)` : ''} ✅`);
      }
      await load(true);
    } catch {
      setError('Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const onBadgeChange = (val: string) => {
    if (val === 'none') {
      setBadgeMode('none');
      setBadgeServiceId('');
    } else if (val === 'custom') {
      setBadgeMode('custom');
      setBadgeServiceId('');
    } else if (val.startsWith('svc:')) {
      setBadgeMode('service');
      setBadgeServiceId(val.slice(4));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-training" />
      </div>
    );
  }

  const coachingServices = services.filter((s) => s.category === 'Coaching');
  const careServices = services.filter((s) => s.category !== 'Coaching');
  const selectValue = badgeMode === 'service' ? `svc:${badgeServiceId}` : badgeMode;

  const weekLabel = (() => {
    const first = new Date(`${days[0]}T00:00:00`);
    const last = new Date(`${days[6]}T00:00:00`);
    const fmt = { day: 'numeric' as const, month: 'short' as const, year: 'numeric' as const };
    return `${first.toLocaleDateString('fr-FR', fmt)} – ${last.toLocaleDateString('fr-FR', fmt)}`;
  })();

  return (
    <div className="min-h-screen bg-white [&_h1]:font-sans [&_h2]:font-sans [&_h3]:font-sans [&_h4]:font-sans [&_button]:font-sans [&_a]:font-sans [&_p]:font-sans [&_span]:font-sans [&_input]:font-sans [&_select]:font-sans">
      <div className="max-w-4xl mx-auto px-3 py-6 space-y-6">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Mes disponibilités</h1>
          <p className="text-sm text-slate-500 mt-1">
            Choisissez un badge (ou un nom libre), puis touchez les cases pour proposer des créneaux. Les cases rouges sont déjà réservées.
          </p>
        </header>

        {/* Interrupteur global : réservations ouvertes / fermées */}
        <div className={`rounded-2xl border-2 p-3 flex items-center justify-between gap-3 ${bookingClosed ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div>
            <p className={`text-sm font-black ${bookingClosed ? 'text-rose-700' : 'text-emerald-700'}`}>
              {bookingClosed ? '🔴 Réservations fermées' : '🟢 Réservations ouvertes'}
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              {bookingClosed ? 'Les clientes ne voient aucun créneau et ne peuvent pas réserver.' : 'Les clientes peuvent réserver vos créneaux et cours.'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => toggleBooking(bookingClosed)}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-black text-white disabled:opacity-50 shrink-0 ${bookingClosed ? 'bg-emerald-500' : 'bg-rose-500'}`}
          >
            {bookingClosed ? 'Réactiver' : 'Tout fermer'}
          </button>
        </div>

        {/* Effacer tout le planning (calendrier + cours) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black text-slate-900">Vider le calendrier & les cours</p>
            <p className="text-[11px] text-slate-500">Supprime tous les créneaux et cours à venir. Les RDV réservés sont conservés.</p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={clearAll}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-sm font-black disabled:opacity-50 shrink-0"
          >
            Tout vider
          </button>
        </div>

        {/* Onglets : Calendrier / Planning des cours */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`min-h-[44px] rounded-xl text-sm font-black transition-colors ${activeTab === 'calendar' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'}`}
          >
            📅 Calendrier
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('classes')}
            className={`min-h-[44px] rounded-xl text-sm font-black transition-colors ${activeTab === 'classes' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'}`}
          >
            🏋️ Planning des cours
          </button>
        </div>

        {activeTab === 'calendar' && (<>
        {/* Sélecteur badge + places */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="badge-select" className="text-xs font-bold text-slate-500">Badge / type de créneau</label>
            <select
              id="badge-select"
              value={selectValue}
              onChange={(e) => onBadgeChange(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border-2 border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 focus:border-training focus:outline-none"
            >
              <option value="none">Aucun — les deux (choisir la couleur)</option>
              <option value="custom">✏️ Nom personnalisé…</option>
              {coachingServices.length > 0 && (
                <optgroup label="Coaching (bleu)">
                  {coachingServices.map((s) => (
                    <option key={s.id} value={`svc:${s.id}`}>{s.title}</option>
                  ))}
                </optgroup>
              )}
              {careServices.length > 0 && (
                <optgroup label="Massages & soins (rose)">
                  {careServices.map((s) => (
                    <option key={s.id} value={`svc:${s.id}`}>{s.title}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {badgeMode === 'custom' && (
            <input
              type="text"
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder="ex. Training de groupe"
              maxLength={40}
              className="w-full min-h-[44px] rounded-lg border-2 border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 focus:border-training focus:outline-none"
            />
          )}

          {badgeMode !== 'service' && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500">Couleur :</span>
              <button
                type="button"
                onClick={() => setSlotCategory(null)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border-2 ${slotCategory === null ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                Les deux
              </button>
              <button
                type="button"
                onClick={() => setSlotCategory('Coaching')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border-2 ${slotCategory === 'Coaching' ? 'bg-training text-white border-training' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                Coaching
              </button>
              <button
                type="button"
                onClick={() => setSlotCategory('Massages')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border-2 ${slotCategory === 'Massages' ? 'bg-care text-white border-care' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                Massage
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Places par créneau :</span>
            <button
              type="button"
              onClick={() => setSlotCapacity((c) => Math.max(1, c - 1))}
              className="min-h-[36px] min-w-[36px] rounded-lg bg-white border-2 border-slate-200 text-slate-700 font-black"
            >
              −
            </button>
            <span className="w-8 text-center font-black text-slate-900">{slotCapacity}</span>
            <button
              type="button"
              onClick={() => setSlotCapacity((c) => Math.min(20, c + 1))}
              className="min-h-[36px] min-w-[36px] rounded-lg bg-white border-2 border-slate-200 text-slate-700 font-black"
            >
              +
            </button>
            <span className="text-[11px] text-slate-400 font-medium">(1 = individuel, + = collectif)</span>
          </div>
        </div>
        </>)}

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

        {activeTab === 'classes' && (<>
        {/* Planning des cours de la semaine */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-slate-900">Planning des cours</h2>
            <button
              type="button"
              onClick={() => { setShowAddClass((v) => !v); if (!classDate) setClassDate(parisDateKey(new Date())); }}
              className="min-h-[40px] px-3 rounded-xl bg-slate-900 text-white text-xs font-black"
            >
              {showAddClass ? 'Fermer' : '+ Ajouter un cours'}
            </button>
          </div>

          {showAddClass && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-bold text-slate-500">Date
                  <input type="date" value={classDate} onChange={(e) => setClassDate(e.target.value)} className="mt-1 w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800" />
                </label>
                <label className="text-[11px] font-bold text-slate-500">Places
                  <input type="number" min={1} max={40} value={classCapacity} onChange={(e) => setClassCapacity(Math.max(1, Math.min(40, Number(e.target.value) || 1)))} className="mt-1 w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-bold text-slate-500">Début
                  <input type="time" value={classStart} onChange={(e) => setClassStart(e.target.value)} className="mt-1 w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800" />
                </label>
                <label className="text-[11px] font-bold text-slate-500">Fin
                  <input type="time" value={classEnd} onChange={(e) => setClassEnd(e.target.value)} className="mt-1 w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800" />
                </label>
              </div>
              <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Nom du cours (ex. Body Pump)" maxLength={40} className="w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-3 text-sm font-bold text-slate-800" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={classCoach} onChange={(e) => setClassCoach(e.target.value)} placeholder="Coach" maxLength={30} className="w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-3 text-sm font-bold text-slate-800" />
                <select value={classCategory ?? 'none'} onChange={(e) => setClassCategory(e.target.value === 'none' ? null : (e.target.value as 'Coaching' | 'Massages'))} className="w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800">
                  <option value="none">Les deux (gris)</option>
                  <option value="Coaching">Coaching (bleu)</option>
                  <option value="Massages">Massage (rose)</option>
                </select>
              </div>
              <label className="text-[11px] font-bold text-slate-500 block">Prestation liée (optionnel)
                <select
                  value={classServiceId}
                  onChange={(e) => setClassServiceId(e.target.value)}
                  className="mt-1 w-full min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800"
                >
                  <option value="">Aucune — visible par toute la catégorie</option>
                  {coachingServices.length > 0 && (
                    <optgroup label="Coaching">
                      {coachingServices.map((s) => (<option key={s.id} value={s.id}>{s.title}</option>))}
                    </optgroup>
                  )}
                  {careServices.length > 0 && (
                    <optgroup label="Massages & soins">
                      {careServices.map((s) => (<option key={s.id} value={s.id}>{s.title}</option>))}
                    </optgroup>
                  )}
                </select>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">Répéter chaque semaine :</span>
                <select value={classRepeat} onChange={(e) => setClassRepeat(Number(e.target.value))} className="min-h-[40px] rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800">
                  {[1, 2, 3, 4, 6, 8, 12].map((n) => (<option key={n} value={n}>{n} semaine{n > 1 ? 's' : ''}</option>))}
                </select>
              </div>
              <button type="button" onClick={submitClass} disabled={busy} className="w-full min-h-[44px] rounded-xl bg-training text-white font-black text-sm disabled:opacity-50">Ajouter le cours</button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {days.map((day) => {
              const d = new Date(`${day}T00:00:00`);
              const daySlots = allSlots.filter((s) => s.day === day).sort((a, b) => a.startHM.localeCompare(b.startHM));
              return (
                <div key={day} className="border border-slate-200 rounded-xl p-2">
                  <div className="text-xs font-black text-slate-700 mb-1">
                    {DAY_LABELS[d.getDay()]} {d.getDate()} {d.toLocaleDateString('fr-FR', { month: 'short', timeZone: 'Europe/Paris' }).replace('.', '')}
                  </div>
                  {daySlots.length === 0 ? (
                    <p className="text-[11px] text-slate-300 font-medium">—</p>
                  ) : (
                    <div className="space-y-1">
                      {daySlots.map((s) => {
                        const cls = s.category === 'Coaching'
                          ? 'bg-training/10 border-training/30 text-training'
                          : s.category === 'Massages'
                            ? 'bg-care/10 border-care/30 text-care'
                            : 'bg-slate-100 border-slate-200 text-slate-600';
                        return (
                          <div key={s.id} className={`rounded-lg border px-2 py-1 flex items-start justify-between gap-1 ${cls}`}>
                            <div className="min-w-0">
                              <div className="text-[11px] font-black leading-tight">{s.startHM}–{s.endHM}</div>
                              <div className="text-[11px] font-bold leading-tight truncate">{s.label || (s.category === 'Coaching' ? 'Coaching' : s.category === 'Massages' ? 'Massage' : 'Créneau')}</div>
                              <div className="text-[10px] leading-tight opacity-80 truncate">
                                {s.coach ? `${s.coach} · ` : ''}{s.capacity > 1 ? `${s.capacity} pl.` : 'individuel'}
                              </div>
                            </div>
                            <button type="button" onClick={() => removeClass(s.id)} disabled={busy} className="text-rose-400 font-black px-1 shrink-0" aria-label="Supprimer">✕</button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        </>)}

        {activeTab === 'calendar' && (<>
        {/* Disponibilités rapides (grille horaire) */}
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
                    <div className={`text-sm font-black leading-tight ${isToday ? 'text-training' : 'text-slate-800'}`}>
                      {d.getDate()}{' '}
                      <span className="text-[10px] font-bold text-slate-500">{d.toLocaleDateString('fr-FR', { month: 'short', timeZone: 'Europe/Paris' }).replace('.', '')}</span>
                    </div>
                    <div className="text-[9px] font-bold text-slate-400">
                      {proposed[day]?.size ?? 0} créneau{(proposed[day]?.size ?? 0) > 1 ? 'x' : ''}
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
                  const isPending = pendingCells.has(`${day}-${hour}`);

                  if (isBooked) {
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedReservation(reservationByCell[`${day}-${hour}`] ?? null)}
                        className="min-h-[44px] rounded-md bg-rose-100 border border-rose-200 flex items-center justify-center text-[11px] font-black text-rose-500 select-none active:scale-95 transition-all"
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
                        className="min-h-[44px] rounded-md bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-300 select-none"
                      >
                        {hourLabel}
                      </div>
                    );
                  }
                  // Disponible (non proposée) ou proposée : cliquable
                  const meta = slotMeta[`${day}-${hour}`];
                  const proposedColor = !meta
                    ? 'bg-training text-white border-training'
                    : meta.category === 'Coaching'
                      ? 'bg-training text-white border-training'
                      : meta.category === 'Massages'
                        ? 'bg-care text-white border-care'
                        : 'bg-slate-500 text-white border-slate-500';
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isPending || busy}
                      onClick={() => toggle(day, hour)}
                      title={isProposed && meta?.label ? meta.label : undefined}
                      className={`min-h-[44px] rounded-md border-2 px-0.5 flex flex-col items-center justify-center leading-none overflow-hidden transition-all active:scale-95 ${
                        isProposed
                          ? proposedColor
                          : 'bg-white border-slate-200 text-slate-500 hover:border-training'
                      } ${isPending ? 'opacity-40' : ''}`}
                    >
                      <span className="text-[11px] font-black">{hourLabel}</span>
                      {isProposed && meta?.label && (
                        <span className="block w-full truncate text-[7px] font-bold opacity-90 text-center">{meta.label}</span>
                      )}
                      {isProposed && meta && meta.capacity > 1 && (
                        <span className="block text-[9px] font-bold opacity-90">×{meta.capacity}</span>
                      )}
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
            Coaching
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-care inline-block" />
            Massage
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-slate-500 inline-block" />
            Les deux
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
          Un créneau proposé = 1 heure. Les clientes ne voient que les heures que vous proposez (et, si vous choisissez un badge service, seules celles de ce service).
        </p>
        </>)}

        {/* Fiche cliente (tap sur une case réservée) */}
        {selectedReservation && (
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center"
            onClick={() => setSelectedReservation(null)}
          >
            <div
              className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-3xl p-6 pb-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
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
                        ? new Date(selectedReservation.startAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) +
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
                      ? 'Payée en ligne ✓'
                      : selectedReservation.paymentMethod === 'stripe'
                        ? 'Paiement en attente'
                        : 'À régler sur place'}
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
                  <div className="border-t border-slate-200 pt-2">
                    <p className="text-[11px] font-black text-slate-400 uppercase">Paiement</p>
                    <p className={`font-black ${selectedReservation.status === 'paye_confirme' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {selectedReservation.status === 'paye_confirme'
                        ? 'Payée en ligne (CB / PayPal / Klarna)'
                        : selectedReservation.paymentMethod === 'stripe'
                          ? 'Paiement en ligne en attente de confirmation'
                          : 'À encaisser sur place le jour du RDV (espèces ou CB)'}
                    </p>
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

                {/* Annulation / remboursement */}
                <div className="grid grid-cols-1 gap-2">
                  {!(selectedReservation.status === 'paye_confirme' && selectedReservation.paymentMethod === 'stripe') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (!window.confirm(`Annuler le rendez-vous de ${selectedReservation.customerName} ? Le créneau sera libéré et un email sera envoyé à la cliente.`)) return;
                      setBusy(true);
                      const result = await dispoCancelReservation(token, selectedReservation.id);
                      setBusy(false);
                      if (!result.success) {
                        setError(result.error || 'Erreur lors de l\'annulation');
                      } else {
                        setSelectedReservation(null);
                        setNotice('Rendez-vous annulé ✅');
                        await load(true);
                      }
                    }}
                    className="min-h-[48px] rounded-2xl bg-white border-2 border-red-200 text-red-500 font-black text-sm hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    Annuler ce rendez-vous
                  </button>
                  )}

                  {selectedReservation.status === 'paye_confirme' && selectedReservation.paymentMethod === 'stripe' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (!window.confirm(`Rembourser ${selectedReservation.totalAmount} € à ${selectedReservation.customerName} ? Le remboursement sera effectué sur son moyen de paiement et le rendez-vous annulé.`)) return;
                        setBusy(true);
                        const result = await dispoRefundReservation(token, selectedReservation.id);
                        setBusy(false);
                        if (!result.success) {
                          setError(result.error || 'Erreur lors du remboursement');
                        } else {
                          setSelectedReservation(null);
                          setNotice('Remboursement effectué ✅');
                          await load(true);
                        }
                      }}
                      className="min-h-[48px] rounded-2xl bg-red-500 text-white font-black text-sm hover:bg-red-600 transition-colors disabled:opacity-50"
                    >
                      💸 Rembourser {selectedReservation.totalAmount} €
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
