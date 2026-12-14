'use client';

import { useEffect, useState } from 'react';
import { Home, Dumbbell, Sparkles, BookOpen, CalendarClock, Instagram } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { CONTACT_INFO } from '@/data/content';

type NavItem = {
  label: string;
  icon: typeof Home;
  href: string;
  external?: boolean;
};

export function MobileNav() {
  const [scrolled, setScrolled] = useState(false);

  // Effet au scroll : la barre reste toujours visible, le verre se densifie
  // simplement une fois la page défilée.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Liens ancres absolus : valides depuis n'importe quelle page (pas seulement la home)
  const NAV_ITEMS: NavItem[] = [
    { label: 'Accueil', icon: Home, href: '/' },
    { label: 'Coaching', icon: Dumbbell, href: '/#coaching' },
    { label: 'Massage', icon: Sparkles, href: '/#massage' },
    { label: 'Créneaux', icon: CalendarClock, href: '/#creneaux' },
    { label: 'Blog', icon: BookOpen, href: '/blog' },
    { label: 'Instagram', icon: Instagram, href: CONTACT_INFO.instagram, external: true },
  ];

  return (
    <>
    {/* Filtre SVG : déformation du contenu derrière la barre (réfraction liquid glass) */}
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <filter id="liquid-glass-distort" x="-20%" y="-30%" width="140%" height="160%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.024" numOctaves="1" seed="8" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <div className="fixed inset-x-0 bottom-0 z-50 md:hidden px-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <div
        className={cn(
          'liquid-glass max-w-lg mx-auto px-5 py-1.5 rounded-full transition-all duration-300',
          scrolled && 'is-scrolled'
        )}
      >
        <nav className="flex justify-between items-center max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const className = cn(
              'flex flex-1 flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl transition-colors min-w-0',
              'text-slate-800 hover:text-slate-900 active:scale-95 drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]'
            );
            const content = (
              <>
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-tight truncate max-w-full">{item.label}</span>
              </>
            );

            if (item.external) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Sab-Fit"
                  className={className}
                >
                  {content}
                </a>
              );
            }

            return (
              <Link key={item.label} href={item.href} className={className}>
                {content}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
    </>
  );
}
