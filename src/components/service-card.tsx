'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Clock, TrendingUp, Sparkles, Dumbbell, Star, Zap, Check, Plus, Minus, CreditCard, ShoppingCart, Flame, Eye, X } from 'lucide-react';
import { type Service } from '@/data/content';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { slugify } from '@/lib/slug';
import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useCart } from '@/context/cart-context';
import Link from 'next/link';
import Image from 'next/image';

interface ServiceCardProps {
  service: Service;
  index: number;
  isNew?: boolean;
  allServices?: Service[];
}

// 🔥 Calcule l'économie en euros entre originalPrice et price
function calcEconomie(price: string, originalPrice?: string): number | null {
  if (!originalPrice) return null;
  const p = parseInt(price.replace(/\s/g, '').replace(/[^0-9]/g, '')) || 0;
  const o = parseInt(originalPrice.replace(/\s/g, '').replace(/[^0-9]/g, '')) || 0;
  return o > p ? o - p : null;
}

export function ServiceCard({ service, index, isNew, allServices }: ServiceCardProps) {
  const isCoaching = service.category === 'Coaching';
  const { items, total, addToCart, removeFromCart } = useCart();
  const cartItem = items.find(i => i.id === service.id);
  const quantity = cartItem?.quantity || 0;
  const [showDetails, setShowDetails] = useState(false);
  const [showUpsell, setShowUpsell] = useState(false);
  const [detailSuggestion, setDetailSuggestion] = useState<Service | null>(null);

  // 3D Tilt Logic
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 30 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 30 });
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["10deg", "-10deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-10deg", "10deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => { x.set(0); y.set(0); };

  // Styles
  const accentColor = isCoaching ? "var(--color-training)" : "var(--color-care)";
  const bgLight = isCoaching ? "bg-training-light" : "bg-care-light";
  const iconBg = isCoaching ? "bg-training" : "bg-care";
  const Icon = isCoaching ? Dumbbell : Sparkles;

  // Marketing Badges
  const isPopular = service.popular;
  const isBestValue = service.bestValue;
  const hasBadge = Boolean(isPopular || isBestValue || isNew);
  const economie = calcEconomie(service.price, service.originalPrice);

  // 💳 Klarna 3x — visible si prix >= 35€
  const numericPrice = parseInt(service.price.replace(/\s/g, '').replace(/[^0-9]/g, '')) || 0;
  const showKlarna = numericPrice >= 35;

  // Prestations complémentaires proposées après le premier ajout au panier
  const suggestions = useMemo(() => {
    const all = allServices ?? [];
    const available = all.filter((s) => s.id !== service.id && !items.some((i) => i.id === s.id));
    const opposite = available.filter((s) => (isCoaching ? s.category !== 'Coaching' : s.category === 'Coaching'));
    const rest = available.filter((s) => !opposite.includes(s));
    return [...opposite, ...rest].slice(0, 3);
  }, [allServices, service.id, items, isCoaching]);

  const handleAdd = () => {
    const wasEmpty = items.length === 0;
    addToCart(service);
    if (wasEmpty && suggestions.length > 0) {
      setShowUpsell(true);
    }
  };

  const upsellModal = showUpsell && typeof document !== 'undefined'
    ? createPortal(
        <div
          className="fixed inset-0 z-[95] bg-black/60 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => { setShowUpsell(false); setDetailSuggestion(null); }}
          role="dialog"
          aria-modal="true"
          aria-label="Compléter votre expérience"
        >
          <div
            className="bg-white w-full max-w-lg rounded-t-3xl md:rounded-3xl overflow-hidden max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {detailSuggestion ? (
            <div className="p-5 md:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDetailSuggestion(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-black text-slate-600 hover:text-slate-900"
                >
                  ← Retour
                </button>
                <button
                  type="button"
                  onClick={() => { setShowUpsell(false); setDetailSuggestion(null); }}
                  className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {detailSuggestion.image && (
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-slate-100">
                  <Image src={detailSuggestion.image} alt={detailSuggestion.title} fill sizes="512px" className="object-cover" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white bg-slate-900">
                    {detailSuggestion.category === 'Coaching' ? 'Coaching' : 'Soin'}
                  </span>
                  {detailSuggestion.duration && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                      <Clock className="w-3 h-3" />
                      {detailSuggestion.duration}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-black text-slate-900 leading-tight">{detailSuggestion.title}</h3>
              </div>
              {detailSuggestion.note && (
                <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs md:text-sm font-black">
                  {detailSuggestion.note}
                </div>
              )}
              <p className="text-slate-600 text-sm md:text-base leading-relaxed whitespace-pre-line">
                {detailSuggestion.description}
              </p>
              {detailSuggestion.objective && (
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-xs md:text-sm text-slate-700 font-bold italic flex items-start gap-2">
                    <TrendingUp className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
                    {detailSuggestion.objective}
                  </p>
                </div>
              )}
              {detailSuggestion.features && detailSuggestion.features.length > 0 && (
                <div className="space-y-2">
                  {detailSuggestion.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <div className="p-1 rounded-full shrink-0 mt-0.5 bg-slate-100">
                        <Check className="w-3.5 h-3.5 text-slate-700" />
                      </div>
                      <span className="text-sm text-slate-700 font-bold">{feature.replace(/\*\*/g, '')}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="pt-4 border-t-2 border-slate-100 flex items-center justify-between gap-3">
                <span className="text-2xl font-black tracking-tight text-slate-900">{detailSuggestion.price}</span>
                <Button
                  type="button"
                  disabled={items.some((i) => i.id === detailSuggestion.id)}
                  className="rounded-lg font-bold tracking-[0.14em] text-white h-12 px-5 border-0 disabled:opacity-60"
                  style={{
                    backgroundImage: detailSuggestion.category === 'Coaching'
                      ? 'linear-gradient(135deg, var(--color-training) 0%, var(--color-training-dark) 100%)'
                      : 'linear-gradient(135deg, var(--color-care) 0%, var(--color-care-dark) 100%)',
                  }}
                  onClick={() => addToCart(detailSuggestion)}
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  {items.some((i) => i.id === detailSuggestion.id) ? 'Ajouté ✓' : 'Ajouter au panier'}
                </Button>
              </div>
            </div>
            ) : (
            <div className="p-5 md:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
                    Compléter votre expérience avec {isCoaching ? 'un soin' : 'un coaching'} ?
                  </h3>
                  <p className="text-sm text-slate-500 font-medium mt-1">
                    Les prestations suivantes seront planifiées avec Sabrina.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpsell(false)}
                  className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 border-y border-slate-100">
                {suggestions.map((sug) => {
                  const inCart = items.some((i) => i.id === sug.id);
                  return (
                    <div key={sug.id} className="flex items-center gap-3 py-3">
                      <button
                        type="button"
                        onClick={() => setDetailSuggestion(sug)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                      >
                        {sug.image && (
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                            <Image src={sug.image} alt={sug.title} fill sizes="56px" className="object-cover" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-black text-slate-900 text-sm leading-tight line-clamp-2 group-hover:underline">{sug.title}</p>
                          <p className="text-xs text-slate-500 font-semibold mt-0.5">
                            {sug.duration ? `${sug.duration} · ` : ''}{sug.price}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
                            <Eye className="w-3 h-3" /> Découvrir
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={inCart}
                        onClick={() => addToCart(sug)}
                        className={`shrink-0 min-h-[40px] px-3 rounded-lg text-xs font-black border-2 transition-colors ${
                          inCart
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white'
                        }`}
                      >
                        {inCart ? '✓ Ajouté' : '+ Ajouter'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-bold text-slate-500">Total de votre panier</span>
                <span className="text-xl font-black text-slate-900">{total} €</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setShowUpsell(false); setDetailSuggestion(null); }}
                  className="rounded-xl h-12 font-bold border-2 border-slate-200 text-slate-700"
                >
                  Ajouter une autre prestation
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setShowUpsell(false);
                    setDetailSuggestion(null);
                    setTimeout(() => {
                      // Priorité à la section créneaux si elle est visible, sinon le formulaire
                      const creneaux = document.getElementById('creneaux');
                      const creneauxVisible =
                        creneaux && !creneaux.classList.contains('hidden') && creneaux.offsetParent !== null;
                      const target = creneauxVisible ? creneaux : document.getElementById('contact');
                      if (!target) return;
                      const offset = window.matchMedia('(min-width: 768px)').matches ? 84 : 12;
                      const top = target.getBoundingClientRect().top + window.scrollY - offset;
                      window.scrollTo({ top, behavior: 'smooth' });
                    }, 150);
                  }}
                  className="rounded-xl h-12 font-bold text-white border-0"
                  style={{
                    backgroundImage: isCoaching
                      ? 'linear-gradient(135deg, var(--color-training) 0%, var(--color-training-dark) 100%)'
                      : 'linear-gradient(135deg, var(--color-care) 0%, var(--color-care-dark) 100%)',
                  }}
                >
                  Finaliser la réservation
                </Button>
              </div>
            </div>
            )}
          </div>
        </div>,
        document.body
      )
    : null;

  const detailsModal = showDetails && typeof document !== 'undefined'
    ? createPortal(
        <div
          className="fixed inset-0 z-[90] bg-black/60 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setShowDetails(false)}
          role="dialog"
          aria-modal="true"
          aria-label={service.title}
        >
          <div
            className="bg-white w-full max-w-lg rounded-t-3xl md:rounded-3xl overflow-hidden max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {service.image && (
              <div className="relative aspect-[16/9] w-full bg-slate-100">
                <Image
                  src={service.image}
                  alt={service.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 512px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            <div className="p-5 md:p-6 space-y-4">
              {!service.image && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDetails(false)}
                    className="w-10 h-10 rounded-full bg-slate-100 text-slate-900 flex items-center justify-center"
                    aria-label="Fermer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white',
                      iconBg
                    )}
                  >
                    {isCoaching ? 'Coaching' : 'Soin'}
                  </span>
                  {service.duration && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                      <Clock className="w-3 h-3" />
                      {service.duration}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-black text-slate-900 leading-tight">{service.title}</h3>
              </div>

              {service.note && (
                <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs md:text-sm font-black">
                  {service.note}
                </div>
              )}

              <p className="text-slate-600 text-sm md:text-base leading-relaxed whitespace-pre-line">
                {service.description}
              </p>

              {service.objective && (
                <div className={cn('p-3 rounded-xl', bgLight)}>
                  <p className="text-xs md:text-sm text-slate-700 font-bold italic flex items-start gap-2">
                    <TrendingUp className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    {service.objective}
                  </p>
                </div>
              )}

              {service.features && service.features.length > 0 && (
                <div className="space-y-2">
                  {service.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <div className={cn('p-1 rounded-full shrink-0 mt-0.5', bgLight)}>
                        <Check className="w-3.5 h-3.5" style={{ color: accentColor }} />
                      </div>
                      <span className="text-sm text-slate-700 font-bold">
                        {feature.replace(/\*\*/g, '')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t-2 border-slate-100 flex items-center justify-between gap-3">
                <div>
                  {service.originalPrice && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-400 line-through decoration-red-500 decoration-2 font-bold">
                        {service.originalPrice}
                      </span>
                      {economie && economie > 0 && (
                        <span className="text-[10px] font-black text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                          -{economie}€
                        </span>
                      )}
                    </div>
                  )}
                  <span className="text-2xl font-black tracking-tight text-slate-900">{service.price}</span>
                </div>
                <Button
                  type="button"
                  className="rounded-lg font-bold tracking-[0.16em] text-white h-12 px-5 border-0"
                  style={{
                    backgroundImage: isCoaching
                      ? 'linear-gradient(135deg, var(--color-training) 0%, var(--color-training-dark) 100%)'
                      : 'linear-gradient(135deg, var(--color-care) 0%, var(--color-care-dark) 100%)',
                  }}
                  onClick={() => {
                    handleAdd();
                    setShowDetails(false);
                  }}
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  {quantity > 0 ? 'Dans le panier ✓' : 'Ajouter au panier'}
                </Button>
              </div>

              <Link
                href={`/services/${slugify(service.title)}`}
                className="block text-center text-xs font-bold text-slate-400 hover:text-slate-700 underline underline-offset-2"
              >
                Voir la fiche complète
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 60, scale: 0.92 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ delay: index * 0.08, duration: 0.5, type: "spring", stiffness: 120 }}
      style={{ perspective: 1000 }}
      className="h-full flex flex-col"
    >
      <motion.div
        style={{ rotateX, rotateY }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(
          "group relative h-full bg-white p-3 md:p-5 lg:p-6 flex flex-col overflow-hidden transition-all duration-300 sketch-card",
          (isPopular || isBestValue)
            ? "border-[3px] z-10"
            : "",
          (isPopular || isBestValue) && isCoaching ? "border-blue-600 shadow-[0_0_30px_rgba(37,99,235,0.35)]" : "",
          (isPopular || isBestValue) && !isCoaching ? "border-rose-600 shadow-[0_0_30px_rgba(225,29,72,0.35)]" : ""
        )}
      >

        {/* MARKETING BADGES — PLUS AGRESSIFS */}
        {isNew && (
          <div className="absolute top-0 left-0 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[11px] font-black uppercase tracking-widest px-5 py-2.5 rounded-br-2xl flex items-center gap-1.5 z-20 shadow-lg">
            <Sparkles className="w-3.5 h-3.5" />
            Nouveauté
          </div>
        )}
        {isPopular && (
          <div className="absolute top-0 right-0 bg-gradient-to-r from-indigo-400 to-purple-400 text-white text-[11px] font-black uppercase tracking-widest px-5 py-2.5 rounded-bl-2xl flex items-center gap-1.5 z-20 shadow-lg">
            <Star className="w-3.5 h-3.5 text-yellow-200 fill-yellow-200 animate-pulse" />
            Top Choix
          </div>
        )}
        {isBestValue && (
          <div className="absolute top-0 right-0 bg-gradient-to-r from-emerald-300 to-teal-300 text-white text-[11px] font-black uppercase tracking-widest px-5 py-2.5 rounded-bl-2xl flex items-center gap-1.5 z-20 shadow-lg">
            <Zap className="w-3.5 h-3.5 fill-white animate-pulse" />
            Best Value
          </div>
        )}

        {/* Gradient Blob Background on Hover */}
        <div
          className="absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[80px] opacity-0 group-hover:opacity-50 transition-opacity duration-500 pointer-events-none"
          style={{ backgroundColor: accentColor }}
        />

        {/* Illustration */}
        {service.image ? (
          <div className="relative -mx-3 -mt-3 md:-mx-5 md:-mt-5 lg:-mx-6 lg:-mt-6 mb-3 md:mb-4 aspect-[16/10] overflow-hidden bg-slate-100">
            <Image
              src={service.image}
              alt={service.title}
              fill
              loading="lazy"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
            {service.duration && (
              <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1 text-[10px] md:text-xs font-black uppercase tracking-wider text-slate-900 bg-white/90 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full shadow">
                <Clock className="w-3 h-3 md:w-3.5 md:h-3.5" />
                {service.duration}
              </div>
            )}
          </div>
        ) : (
          <>
            {hasBadge && <div className="h-8 shrink-0" aria-hidden="true" />}
            <div className="relative z-10 flex justify-between items-start mb-2 md:mb-4">
              <div className={cn("p-2 md:p-3 rounded-xl md:rounded-2xl text-white shadow-xl transition-transform group-hover:scale-110 duration-300", iconBg)}>
                <Icon className="w-5 h-5 md:w-6 md:h-6" />
              </div>
              {service.duration && (
                <div className="flex items-center text-[9px] md:text-xs font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2 md:px-4 py-1 md:py-2 rounded-full mt-1 mr-1 border border-slate-200">
                  <Clock className="w-3 h-3 md:w-3.5 md:h-3.5 mr-1 md:mr-1.5" />
                  {service.duration}
                </div>
              )}
            </div>
          </>
        )}

        <div className="relative z-10 space-y-1 md:space-y-2 mb-2 md:mb-3">
            <Link href={`/services/${slugify(service.title)}`} className="block">
              <h3 className="text-base md:text-xl font-black text-slate-900 leading-tight line-clamp-2 transition-all hover:underline underline-offset-4 decoration-slate-300">
                {service.title}
              </h3>
            </Link>
        </div>

        {/* Accroche courte (tout le détail est dans la modale « Découvrir ») */}
        {service.objective && (
          <p className="relative z-10 text-slate-500 text-xs md:text-sm mb-3 leading-relaxed font-semibold line-clamp-2 flex-grow">
            {service.objective}
          </p>
        )}

        {/* Footer with Price and Action */}
        <div className="relative z-10 mt-auto pt-2 md:pt-4 border-t-2 border-slate-100 flex flex-col gap-2 md:gap-3">
          <div className="text-left">
             {service.originalPrice && (
                 <div className="flex items-center gap-1 md:gap-2 mb-0.5">
                     <span className="text-[10px] md:text-sm text-slate-400 line-through decoration-red-500 decoration-[3px] font-bold">
                         {service.originalPrice}
                     </span>
                     {economie && economie > 0 && (
                         <span className="text-[8px] md:text-[10px] font-black text-red-600 bg-red-50 border border-red-200 px-1 py-0.5 rounded">
                             -{economie}€
                         </span>
                     )}
                 </div>
             )}
             <div className="flex items-center gap-2 flex-wrap">
               <span className={cn("text-xl md:text-2xl lg:text-3xl font-black tracking-tight", isBestValue ? "text-teal-600" : "text-slate-900")}>
                   {service.price}
               </span>
               {showKlarna && (
                   <span className="inline-flex items-center gap-1 text-[7px] md:text-xs font-black text-white bg-gradient-to-r from-rose-300 to-pink-400 px-1.5 md:px-3 py-0.5 md:py-1.5 rounded-full shadow-lg shadow-rose-300/30">
                       <CreditCard className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
                       3x sans frais
                   </span>
               )}
             </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDetails(true)}
              className="flex-1 rounded-lg font-bold h-10 md:h-12 text-[12px] md:text-sm px-2 md:px-3 border-2 border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Eye className="w-4 h-4 mr-1.5" />
              Découvrir
            </Button>

            {quantity > 0 ? (
              <div className="flex items-center gap-1.5 flex-1">
                <Button
                  size="icon"
                  variant="outline"
                  className="rounded-lg h-10 w-10 md:h-12 md:w-12 border-slate-200 hover:bg-slate-50 shrink-0"
                  onClick={() => removeFromCart(service.id)}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="font-black text-lg md:text-xl flex-1 text-center">{quantity}</span>
                <Button
                  size="icon"
                  className="rounded-lg h-10 w-10 md:h-12 md:w-12 text-white shadow-lg shrink-0"
                  style={{ backgroundColor: accentColor }}
                  onClick={() => addToCart(service)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button
                className="group/btn flex-1 rounded-lg font-bold tracking-[0.12em] md:tracking-[0.18em] text-white h-10 md:h-12 text-[11px] md:text-sm px-2 md:px-4 border-0 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  backgroundImage: isCoaching
                    ? 'linear-gradient(135deg, var(--color-training) 0%, var(--color-training-dark) 100%)'
                    : 'linear-gradient(135deg, var(--color-care) 0%, var(--color-care-dark) 100%)',
                  boxShadow: isCoaching
                    ? '0 12px 24px -10px rgba(99,102,241,0.65)'
                    : '0 12px 24px -10px rgba(236,72,153,0.65)',
                }}
                onClick={handleAdd}
              >
                <ShoppingCart className="w-4 h-4 mr-1.5" />
                <span className="hidden md:inline uppercase">Ajouter au panier</span>
                <span className="md:hidden">Ajouter</span>
              </Button>
            )}
          </div>
        </div>
      </motion.div>
      {detailsModal}
      {upsellModal}
    </motion.div>
  );
}
