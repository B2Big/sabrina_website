'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Service } from '@/data/content';
import { ServiceCard } from '@/components/service-card';
import { cn } from '@/lib/utils';

const SUBCATEGORY_LABELS: Record<string, string> = {
  'Unité': "À l'unité",
  'Pack': 'Packs',
  'Programme': 'Programmes',
  'Cure': 'Cures',
  'Collectif': 'Cours collectifs',
};

// Ordre d'affichage des onglets
const SUBCATEGORY_ORDER = ['Unité', 'Pack', 'Programme', 'Cure', 'Collectif'];

function labelFor(sub: string): string {
  return SUBCATEGORY_LABELS[sub] || sub;
}

type ServiceGridProps = {
  services: Service[];
  latestId?: string | null;
  theme?: 'dark' | 'light';
  allServices?: Service[];
};

/**
 * Grille de prestations avec barre d'onglets par sous-catégorie (subcategory).
 * Les prestations sans sous-catégorie restent visibles dans « Tout voir ».
 */
export function ServiceGrid({ services, latestId, theme = 'light', allServices }: ServiceGridProps) {
  const [selected, setSelected] = useState<string>('all');
  const rootRef = useRef<HTMLDivElement>(null);

  const present = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of services) {
      if (s.subcategory) counts.set(s.subcategory, (counts.get(s.subcategory) ?? 0) + 1);
    }
    const ordered = [...SUBCATEGORY_ORDER.filter((c) => counts.has(c)), ...[...counts.keys()].filter((c) => !SUBCATEGORY_ORDER.includes(c))];
    return ordered;
  }, [services]);

  const countFor = useMemo(() => {
    const counts: Record<string, number> = { all: services.length };
    for (const s of services) {
      if (s.subcategory) counts[s.subcategory] = (counts[s.subcategory] ?? 0) + 1;
    }
    return counts;
  }, [services]);

  const visible = useMemo(
    () => (selected === 'all' ? services : services.filter((s) => s.subcategory === selected)),
    [services, selected]
  );

  const isDark = theme === 'dark';

  const handleSelect = (key: string) => {
    setSelected(key);
  };

  // Après application du filtre (grille redimensionnée), remonte sur les premières cartes
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    const id = requestAnimationFrame(() => {
      const el = rootRef.current;
      if (!el) return;
      const offset = window.matchMedia('(min-width: 768px)').matches ? 84 : 12;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      if (window.scrollY > top) {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [selected]);

  return (
    <div ref={rootRef}>
      {present.length > 1 && (
        <div
          className="sticky top-3 md:top-20 z-30 mb-8 md:mb-10 flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filtrer les prestations par format"
        >
          {['all', ...present].map((key) => {
            const active = selected === key;
            const label = key === 'all' ? 'Tout voir' : labelFor(key);
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelect(key)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs md:text-sm font-black uppercase tracking-wider transition-colors border-2 whitespace-nowrap',
                  isDark
                    ? active
                      ? 'bg-white text-slate-900 border-white shadow-lg'
                      : 'bg-slate-900/80 text-white/90 border-white/20 hover:bg-slate-900 hover:text-white'
                    : active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                      : 'bg-white/90 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
                )}
              >
                {label}
                <span
                  className={cn(
                    'ml-1.5 text-[10px] font-black opacity-70',
                    active && (isDark ? 'text-slate-500' : 'text-white/80')
                  )}
                >
                  {countFor[key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <article
        className={cn(
          'grid gap-5 md:gap-8 lg:gap-10 relative z-10',
          visible.length === 1
            ? 'grid-cols-1 max-w-sm mx-auto'
            : visible.length === 2
              ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        )}
      >
        {visible.map((service, index) => (
          <ServiceCard
            key={service.id}
            service={service}
            index={index}
            isNew={service.id === latestId}
            allServices={allServices ?? services}
          />
        ))}
      </article>
    </div>
  );
}
