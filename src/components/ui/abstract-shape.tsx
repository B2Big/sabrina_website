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

  return (
    <div
      ref={ref}
      className="shape3d relative w-full h-56 md:h-80 max-w-md mx-auto flex items-center justify-center select-none"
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
              className="absolute w-[190px] h-[190px] md:w-[270px] md:h-[270px] rounded-full border-2 pointer-events-none"
              style={{ borderColor: theme.ring, transform: 'rotateX(74deg) rotateZ(18deg)' }}
            />
            {/* Cube 3D */}
            <div className="shape3d-cube relative" style={{ transformStyle: 'preserve-3d' }}>
              {CUBE_FACES.map(({ cls, key }) => (
                <div key={cls} className={`cube-face ${cls}`} style={{ background: THEME.training[key] }}>
                  {cls === 'cube-front' && (
                    <div className="flex flex-col items-center gap-1.5 text-white">
                      <Dumbbell className="w-8 h-8 md:w-11 md:h-11" />
                      <span className="text-[9px] md:text-[11px] font-black uppercase tracking-[0.25em]">
                        {THEME.training.label}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {/* Satellites */}
            <div
              className="absolute -right-8 -top-6 md:-right-12 md:-top-8 w-8 h-8 md:w-11 md:h-11 rounded-lg shadow-xl"
              style={{ background: theme.satellite, transform: 'rotate(18deg) translateZ(70px)' }}
            />
            <div
              className="absolute -left-9 bottom-2 md:-left-14 md:bottom-4 w-6 h-6 md:w-8 md:h-8 rounded-full shadow-lg"
              style={{ background: theme.satellite, transform: 'translateZ(50px)' }}
            />
            <div
              className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-0 h-0"
              style={{
                borderLeft: '16px solid transparent',
                borderRight: '16px solid transparent',
                borderBottom: '24px solid #22d3ee',
                transform: 'translateZ(30px) rotate(12deg)',
              }}
            />
          </>
        )}

        {type === 'why' && (
          <>
            {/* Anneau */}
            <div
              className="absolute w-[200px] h-[200px] md:w-[280px] md:h-[280px] rounded-full border-2 pointer-events-none"
              style={{ borderColor: theme.ring, transform: 'rotateY(68deg) rotateZ(-20deg)' }}
            />
            {/* Pile d'hexagones 3D */}
            <div className="relative w-36 h-36 md:w-48 md:h-48" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(58deg) rotateZ(12deg)' }}>
              {[
                { z: -58, opacity: 0.25, color: 'linear-gradient(135deg, #64748b, #94a3b8)' },
                { z: -28, opacity: 0.45, color: 'linear-gradient(135deg, #cbd5e1, #e2e8f0)' },
                { z: 0, opacity: 0.95, color: 'linear-gradient(135deg, #ffffff, #e2e8f0)' },
                { z: 28, opacity: 0.7, color: 'linear-gradient(135deg, #f8fafc, #cbd5e1)' },
              ].map((layer) => (
                <div
                  key={layer.z}
                  className="absolute inset-0 shadow-xl"
                  style={{
                    clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0% 50%)',
                    background: layer.color,
                    opacity: layer.opacity,
                    transform: `translateZ(${layer.z}px) scale(${1 - Math.abs(layer.z) / 300})`,
                  }}
                />
              ))}
            </div>
            {/* Pastille centrale */}
            <div
              className="absolute flex flex-col items-center gap-1 text-slate-900"
              style={{ transform: 'translateZ(78px)' }}
            >
              <Sparkles className="w-7 h-7 md:w-9 md:h-9" />
              <span className="text-[9px] md:text-[11px] font-black uppercase tracking-[0.25em]">
                {theme.label}
              </span>
            </div>
            {/* Satellites */}
            <div
              className="absolute -right-9 top-4 md:-right-14 md:top-6 w-7 h-7 md:w-10 md:h-10 rounded-full shadow-xl"
              style={{ background: theme.satellite, transform: 'translateZ(64px)' }}
            />
            <div
              className="absolute -left-8 -bottom-4 md:-left-12 md:-bottom-6 w-0 h-0"
              style={{
                borderLeft: '14px solid transparent',
                borderRight: '14px solid transparent',
                borderBottom: '22px solid #e2e8f0',
                transform: 'translateZ(44px) rotate(-16deg)',
              }}
            />
          </>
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
        {type !== 'care' && (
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
