'use client';

import { useEffect, useRef } from 'react';
import { Dumbbell, Flower2, HelpCircle, Sparkles } from 'lucide-react';

/**
 * Visuels géométriques 3D distincts par section (CSS pur, transforms GPU).
 * - "training" : cube 3D bleu (en-tête section Coaching)
 * - "why"      : hexagones empilés en 3D bleu (Pourquoi choisir Sab-Fit)
 * - "care"     : orbe + anneaux orbitaux rose (en-tête section Soins)
 * - "faq"      : shards triangulaires 3D rose (FAQ)
 *
 * Animation : rotation 3D pilotée par le scroll (variable CSS `--p` mise à
 * jour dans un rAF, seulement quand le visuel est à l'écran).
 */
export type ShapeType = 'training' | 'care' | 'why' | 'faq';

const THEME = {
  training: {
    Icon: Dumbbell,
    label: 'Coaching',
    front: 'linear-gradient(135deg, rgba(59,130,246,0.92), rgba(79,70,229,0.92))',
    back: 'linear-gradient(135deg, rgba(6,182,212,0.75), rgba(59,130,246,0.75))',
    side: 'linear-gradient(135deg, rgba(99,102,241,0.7), rgba(14,165,233,0.7))',
    top: 'linear-gradient(135deg, rgba(165,243,252,0.75), rgba(99,102,241,0.75))',
    glow: 'rgba(99,102,241,0.35)',
    ring: 'rgba(147,197,253,0.45)',
    satellite: 'linear-gradient(135deg, #22d3ee, #6366f1)',
    chipBg: 'bg-white text-slate-900',
    chip: 'Force · Équilibre',
    accent: '#22d3ee',
  },
  why: {
    Icon: Sparkles,
    label: 'Sur-mesure',
    glow: 'rgba(255,255,255,0.16)',
    ring: 'rgba(255,255,255,0.35)',
    satellite: 'linear-gradient(135deg, #ffffff, #cbd5e1)',
    chipBg: 'bg-white text-slate-900',
    chip: 'Méthode · Résultats',
    accent: '#e2e8f0',
  },
  care: {
    Icon: Flower2,
    label: 'Self Care',
    glow: 'rgba(244,114,182,0.32)',
    ring: 'rgba(244,114,182,0.4)',
    satellite: 'linear-gradient(135deg, #fb7185, #f472b6)',
    chipBg: 'bg-slate-900 text-white',
    chip: 'Détente · Récupération',
    accent: '#fb7185',
    orb: 'radial-gradient(circle at 32% 28%, #fff1f5 0%, #fbcfe8 22%, #f472b6 62%, #be185d 100%)',
  },
  faq: {
    Icon: HelpCircle,
    label: 'FAQ',
    glow: 'rgba(15,23,42,0.16)',
    ring: 'rgba(15,23,42,0.28)',
    satellite: 'linear-gradient(135deg, #334155, #0f172a)',
    chipBg: 'bg-slate-900 text-white',
    chip: 'Réponses claires',
    accent: '#0f172a',
  },
} as const;

const CUBE_FACES = [
  { cls: 'cube-front', key: 'front' },
  { cls: 'cube-back', key: 'back' },
  { cls: 'cube-right', key: 'side' },
  { cls: 'cube-left', key: 'side' },
  { cls: 'cube-top', key: 'top' },
  { cls: 'cube-bottom', key: 'side' },
] as const;

export function AbstractShape({ type }: { type: ShapeType }) {
  const ref = useRef<HTMLDivElement>(null);
  const theme = THEME[type];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;

    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (r.bottom < -150 || r.top > vh + 150) return;
      // 0 = entre par le bas de l'écran, 1 = sort par le haut
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      el.style.setProperty('--p', p.toFixed(3));
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Bulles « qui pop » (visuel Coaching) : animation déclenchée à l'entrée dans l'écran
  useEffect(() => {
    if (type !== 'why') return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        el.classList.toggle('in-view', visible);
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [type]);

  return (
    <div
      ref={ref}
      className={
        'shape3d relative w-full h-56 md:h-80 max-w-md mx-auto flex items-center justify-center select-none ' +
        (type === 'training' ? 'pt-10 md:pt-12' : '')
      }
      style={{ perspective: '900px' }}
      aria-hidden="true"
    >
      <div className="shape3d-inner relative flex items-center justify-center">
        {/* Halo doux */}
        <div
          className="absolute w-[260px] h-[260px] md:w-[360px] md:h-[360px] rounded-full pointer-events-none"
          style={{ background: `radial-gradient(closest-side, ${theme.glow}, transparent)` }}
        />

        {type === 'training' && (
          <>
            {/* Anneau orbital */}
            <div
              className="absolute w-[170px] h-[170px] md:w-[240px] md:h-[240px] rounded-full border-2 pointer-events-none"
              style={{ borderColor: theme.ring, transform: 'rotateX(74deg) rotateZ(14deg)' }}
            />
            {/* Éclair 3D extrudé (performance / énergie) */}
            <div className="relative w-28 h-40 md:w-40 md:h-60" style={{ transformStyle: 'preserve-3d' }}>
              {[
                { z: -36, fill: '#1e1b4b', op: 0.9 },
                { z: -22, fill: '#312e81', op: 0.92 },
                { z: -8, fill: '#4338ca', op: 0.95 },
                { z: 10, fill: 'url(#bolt-front)', op: 1 },
              ].map((layer, i) => (
                <svg
                  key={layer.z}
                  viewBox="0 0 120 180"
                  className="absolute inset-0 w-full h-full"
                  style={{ transform: `translateZ(${layer.z}px)` }}
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="bolt-front" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#a5f3fc" />
                      <stop offset="45%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#4f46e5" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="76,4 14,104 52,104 38,176 108,68 66,68 92,4"
                    fill={layer.fill}
                    opacity={layer.op}
                    stroke={i === 3 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth={i === 3 ? 2.5 : 1.5}
                    strokeLinejoin="round"
                  />
                  {i === 3 && (
                    <polygon
                      points="70,28 42,88 58,88 50,132 78,86 60,86 72,28"
                      fill="rgba(255,255,255,0.35)"
                    />
                  )}
                </svg>
              ))}
            </div>
            {/* Satellites */}
            <div
              className="absolute -right-7 top-4 md:-right-10 md:top-8 w-6 h-6 md:w-8 md:h-8 rounded-lg shadow-xl"
              style={{ background: theme.satellite, transform: 'rotate(18deg) translateZ(70px)' }}
            />
            <div
              className="absolute -left-8 bottom-6 md:-left-12 md:bottom-10 w-4 h-4 md:w-6 md:h-6 rounded-full shadow-lg"
              style={{ background: theme.satellite, transform: 'translateZ(50px)' }}
            />
            <div
              className="absolute left-6 -top-2 md:left-10 md:top-2 w-2.5 h-2.5 rounded-full bg-cyan-300 shadow" />
            <div
              className="absolute right-2 bottom-8 w-2 h-2 rounded-full bg-indigo-300/80 shadow" />
          </>
        )}

        {type === 'why' && (
          <div className="relative w-64 h-52 md:w-80 md:h-64" style={{ transformStyle: 'preserve-3d' }}>
            {[
              { text: 'Sur-mesure', style: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 md:w-36 md:h-36 bg-gradient-to-br from-cyan-300/90 via-sky-500/85 to-indigo-600/90 text-white border border-white/30 shadow-2xl shadow-sky-500/30', delay: '0ms', z: 60 },
              { text: 'Écoute', style: '-left-1 md:left-0 top-2 w-20 h-20 md:w-24 md:h-24 bg-cyan-400/15 text-cyan-50 border border-cyan-200/40', delay: '110ms', z: 30 },
              { text: 'Progression', style: '-right-1 md:right-0 top-0 w-24 h-24 md:w-28 md:h-28 bg-blue-500/15 text-blue-50 border border-blue-300/35', delay: '200ms', z: 40 },
              { text: 'Résultats', style: '-right-2 md:-right-2 bottom-1 w-24 h-24 md:w-28 md:h-28 bg-gradient-to-br from-sky-400/80 to-blue-600/80 text-white border border-white/25 shadow-xl shadow-blue-500/30', delay: '290ms', z: 50 },
              { text: 'Bienveillance', style: '-left-3 md:-left-2 bottom-0 w-24 h-24 md:w-28 md:h-28 bg-indigo-400/15 text-indigo-50 border border-indigo-200/35', delay: '380ms', z: 35 },
              { text: 'Régularité', style: 'left-1/2 -translate-x-1/2 -bottom-5 w-24 h-16 md:w-28 md:h-20 bg-blue-900/70 text-blue-50 border border-blue-300/30 shadow-xl', delay: '470ms', z: 20 },
            ].map((b) => (
              <div
                key={b.text}
                className={`bubble absolute rounded-full flex items-center justify-center text-center font-black uppercase tracking-wide leading-tight px-2 ${b.style}`}
                style={{ animationDelay: b.delay, zIndex: b.z }}
              >
                <span className="text-[9px] md:text-[11px]">{b.text}</span>
              </div>
            ))}
            {/* Petites bulles décoratives */}
            <span className="bubble absolute left-6 -top-2 w-4 h-4 md:w-5 md:h-5 rounded-full bg-cyan-300/50" style={{ animationDelay: '520ms' }} />
            <span className="bubble absolute right-8 top-1/2 w-3 h-3 md:w-4 md:h-4 rounded-full bg-blue-300/40" style={{ animationDelay: '580ms' }} />
            <span className="bubble absolute left-1/2 top-0 w-2.5 h-2.5 rounded-full bg-indigo-300/50" style={{ animationDelay: '640ms' }} />
          </div>
        )}

        {type === 'care' && (
          <>
            {/* Fleur géométrique 3D (pétales en couronne + profondeur alternée) */}
            <div className="relative w-36 h-36 md:w-48 md:h-48" style={{ transformStyle: 'preserve-3d' }}>
              {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                <div
                  key={deg}
                  className="absolute inset-0 flex justify-center"
                  style={{ transform: `rotateZ(${deg}deg)` }}
                >
                  <div
                    className="w-10 h-20 md:w-14 md:h-28 rounded-full shadow-lg border border-white/60"
                    style={{
                      background:
                        i % 2 === 0
                          ? 'linear-gradient(180deg, #fbcfe8 0%, #f472b6 100%)'
                          : 'linear-gradient(180deg, #fda4af 0%, #fb7185 100%)',
                      opacity: 0.88,
                      transform: `translateY(-14px) translateZ(${i % 2 === 0 ? 18 : 34}px)`,
                    }}
                  />
                </div>
              ))}
              {/* Cœur */}
              <div
                className="absolute top-1/2 left-1/2 w-14 h-14 md:w-20 md:h-20 rounded-full bg-white shadow-xl flex items-center justify-center border-4 border-rose-100"
                style={{ transform: 'translate(-50%, -50%) translateZ(64px)' }}
              >
                <Flower2 className="w-6 h-6 md:w-8 md:h-8 text-care" />
              </div>
            </div>
            {/* Anneau orbital */}
            <div
              className="absolute w-[210px] h-[210px] md:w-[290px] md:h-[290px] rounded-full border-2 pointer-events-none"
              style={{ borderColor: theme.ring, transform: 'rotateX(74deg) rotateY(-14deg)' }}
            />
            {/* Perles en orbite */}
            <div
              className="absolute w-4 h-4 md:w-5 md:h-5 rounded-full shadow-lg"
              style={{ background: theme.satellite, transform: 'translate3d(88px, -46px, 50px)' }}
            />
            <div
              className="absolute w-3 h-3 md:w-4 md:h-4 rounded-full shadow-lg"
              style={{ background: theme.satellite, transform: 'translate3d(-90px, 42px, 38px)' }}
            />
            {/* Label */}
            <div
              className="absolute -bottom-10 md:-bottom-12 left-1/2 flex items-center gap-2 text-slate-800"
              style={{ transform: 'translateZ(70px) translateX(-50%)' }}
            >
              <Flower2 className="w-5 h-5 md:w-6 md:h-6 text-care" />
              <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.28em]">
                Self Care
              </span>
            </div>
          </>
        )}

        {type === 'faq' && (
          <>
            {/* Diamant / gemme 3D (carrés empilés en profondeur) */}
            <div className="relative w-36 h-36 md:w-48 md:h-48" style={{ transformStyle: 'preserve-3d' }}>
              {[
                { z: -46, scale: 1.08, color: 'linear-gradient(135deg, #475569, #1e293b)', op: 0.5 },
                { z: -16, scale: 1.0, color: 'linear-gradient(135deg, #1e293b, #0f172a)', op: 0.85 },
                { z: 18, scale: 0.92, color: 'linear-gradient(135deg, #0f172a, #020617)', op: 1 },
              ].map((layer) => (
                <div
                  key={layer.z}
                  className="absolute inset-0 rounded-2xl shadow-xl border border-white/15"
                  style={{
                    background: layer.color,
                    opacity: layer.op,
                    transform: `rotate(45deg) translateZ(${layer.z}px) scale(${layer.scale})`,
                  }}
                />
              ))}
              {/* Icône au cœur du diamant */}
              <div
                className="absolute top-1/2 left-1/2 w-12 h-12 md:w-16 md:h-16 rounded-full bg-white shadow-xl flex items-center justify-center"
                style={{ transform: 'translate(-50%, -50%) translateZ(56px)' }}
              >
                <HelpCircle className="w-6 h-6 md:w-8 md:h-8 text-slate-900" />
              </div>
            </div>
            {/* Anneau orbital */}
            <div
              className="absolute w-[210px] h-[210px] md:w-[290px] md:h-[290px] rounded-full border-2 pointer-events-none"
              style={{ borderColor: theme.ring, transform: 'rotateX(70deg) rotateZ(-28deg)' }}
            />
            {/* Satellites discrets */}
            <div
              className="absolute -right-8 -top-4 md:-right-12 md:-top-6 w-5 h-5 md:w-7 md:h-7 rounded-full shadow-lg"
              style={{ background: theme.satellite, transform: 'translateZ(64px)' }}
            />
            <div
              className="absolute -left-9 bottom-3 md:-left-14 md:bottom-5 w-4 h-4 md:w-6 md:h-6 rounded-md bg-slate-800 shadow-lg"
              style={{ transform: 'rotate(24deg) translateZ(44px)' }}
            />
            <div
              className="absolute -bottom-7 left-1/2 w-0 h-0"
              style={{
                borderLeft: '12px solid transparent',
                borderRight: '12px solid transparent',
                borderBottom: '18px solid #334155',
                transform: 'translateX(-50%) translateZ(30px) rotate(10deg)',
              }}
            />
          </>
        )}

        {/* Pastille (training / why / faq) */}
        {type !== 'care' && type !== 'why' && (
          <div
            className={`absolute -top-10 md:-top-12 rounded-2xl px-3 py-1.5 text-[9px] md:text-[10px] font-black uppercase tracking-wider shadow-xl whitespace-nowrap ${theme.chipBg}`}
            style={{ transform: 'translateZ(90px)' }}
          >
            {theme.chip}
          </div>
        )}
      </div>
    </div>
  );
}
