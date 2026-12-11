'use client';

import { useState, useEffect, useCallback } from 'react';
import { Loader2, Plus, X, Calendar, Clock, Lock } from 'lucide-react';
import {
  dispoGetData,
  dispoAddSlot,
  dispoRemoveSlot,
  dispoCloseDay,
  dispoRemoveUnavailability,
} from '@/app/dispo/dispo-actions';

type Slot = { id: string; startAt: string; endAt: string };
type Unavailability = { id: string; startAt: string; endAt: string; reason: string | null };

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
}
function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
}

export function DispoManager({ token }: { token: string }) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [closed, setClosed] = useState<Unavailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [closeDate, setCloseDate] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dispoGetData(token);
      setSlots(data.availabilitySlots);
      setClosed(data.unavailabilities);
    } catch {
      setError('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const propose = async () => {
    if (!date) {
      setError('Choisissez une date');
      return;
    }
    setBusy('propose');
    setError(null);
    setNotice(null);
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    if (end.getTime() <= start.getTime()) {
      setError('L\'heure de fin doit être après l\'heure de début');
      setBusy(null);
      return;
    }
    const result = await dispoAddSlot(token, start.toISOString(), end.toISOString());
    if (!result.success) setError(result.error || 'Erreur');
    else {
      setNotice('Créneau proposé — visible sur le site ✅');
      setDate('');
    }
    setBusy(null);
    await load();
  };

  const removeSlot = async (id: string) => {
    setBusy(id);
    await dispoRemoveSlot(token, id);
    setBusy(null);
    await load();
  };

  const closeDay = async () => {
    if (!closeDate) {
      setError('Choisissez une date à fermer');
      return;
    }
    setBusy('close');
    setError(null);
    setNotice(null);
    const result = await dispoCloseDay(token, closeDate);
    if (!result.success) setError(result.error || 'Erreur');
    else {
      setNotice('Journée fermée — plus aucun créneau réservable ce jour-là ✅');
      setCloseDate('');
    }
    setBusy(null);
    await load();
  };

  const reopen = async (id: string) => {
    setBusy(id);
    await dispoRemoveUnavailability(token, id);
    setBusy(null);
    await load();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-training" />
      </div>
    );
  }

  return (
    <div className="min-h-screen paper-texture bg-[#FFFBF5]">
      <div className="max-w-lg mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <header className="text-center">
          <h1 className="text-4xl font-black tracking-tighter text-slate-900">
            Mes <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-cyan-300 to-mint-300">disponibilités</span>
          </h1>
          <p className="text-slate-500 font-medium mt-2">
            Proposez vos créneaux : seuls ces horaires seront réservables par vos clientes.
          </p>
        </header>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm font-bold text-center">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-sm font-bold text-center">
            {notice}
          </div>
        )}

        {/* 1. Proposer un créneau */}
        <section className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-[3px_4px_0px_0px_rgba(45,42,38,0.12)] space-y-3">
          <h2 className="font-black text-slate-900 text-lg flex items-center gap-2">
            <Plus className="w-5 h-5 text-training" />
            Proposer un créneau
          </h2>
          <input
            type="date"
            value={date}
            min={new Date().toLocaleDateString('en-CA')}
            onChange={(e) => setDate(e.target.value)}
            className="w-full min-h-[52px] px-4 rounded-xl border-2 border-slate-200 text-base font-bold text-slate-800"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase ml-1">Début</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[52px] px-3 rounded-xl border-2 border-slate-200 text-base font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase ml-1">Fin</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[52px] px-3 rounded-xl border-2 border-slate-200 text-base font-bold text-slate-800"
              />
            </div>
          </div>
          <button
            onClick={propose}
            disabled={busy === 'propose'}
            className="w-full min-h-[56px] rounded-2xl bg-training text-white font-black text-lg shadow-xl shadow-training/20 hover:bg-training-dark active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy === 'propose' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            Proposer
          </button>
        </section>

        {/* 2. Créneaux proposés */}
        <section>
          <h2 className="font-black text-slate-900 text-lg mb-3 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-training" />
            Créneaux proposés ({slots.length})
          </h2>
          {slots.length === 0 ? (
            <p className="text-slate-400 text-sm font-medium bg-white border border-slate-200 rounded-2xl p-4 text-center">
              Aucun créneau proposé pour l&apos;instant.
            </p>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between gap-3 bg-white border-2 border-slate-200 rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-training shrink-0" />
                    <span className="font-bold text-slate-800">
                      {fmtDate(slot.startAt)} · {fmtTime(slot.startAt)} – {fmtTime(slot.endAt)}
                    </span>
                  </div>
                  <button
                    onClick={() => removeSlot(slot.id)}
                    disabled={busy === slot.id}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-50"
                    aria-label="Retirer ce créneau"
                  >
                    {busy === slot.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-5 h-5" />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Fermer une journée */}
        <section className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-[3px_4px_0px_0px_rgba(45,42,38,0.12)] space-y-3">
          <h2 className="font-black text-slate-900 text-lg flex items-center gap-2">
            <Lock className="w-5 h-5 text-rose-500" />
            Fermer une journée
          </h2>
          <input
            type="date"
            value={closeDate}
            min={new Date().toLocaleDateString('en-CA')}
            onChange={(e) => setCloseDate(e.target.value)}
            className="w-full min-h-[52px] px-4 rounded-xl border-2 border-slate-200 text-base font-bold text-slate-800"
          />
          <button
            onClick={closeDay}
            disabled={busy === 'close'}
            className="w-full min-h-[56px] rounded-2xl bg-rose-500 text-white font-black text-lg shadow-xl shadow-rose-200 hover:bg-rose-600 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy === 'close' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-5 h-5" />}
            Fermer cette journée
          </button>

          {closed.length > 0 && (
            <div className="space-y-2 pt-2">
              {closed.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                  <span className="text-sm font-bold text-slate-600">
                    {fmtDate(u.startAt)} · fermé
                  </span>
                  <button
                    onClick={() => reopen(u.id)}
                    disabled={busy === u.id}
                    className="min-h-[44px] px-3 rounded-lg text-emerald-600 font-bold text-sm hover:bg-emerald-50 disabled:opacity-50"
                  >
                    Rouvrir
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="text-center text-[11px] text-slate-400 font-medium">
          Gardez cette page sur votre écran d&apos;accueil : elle ne demande aucune connexion.
        </p>
      </div>
    </div>
  );
}
