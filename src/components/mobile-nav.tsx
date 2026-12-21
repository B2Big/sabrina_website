'use client';

import { useEffect, useState } from 'react';
import { Home, Dumbbell, Sparkles, CalendarClock, Instagram, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  const pathname = usePathname();

  // Effet au scroll : la barre reste toujours visible, le verre se densifie
  // simplement une fois la page défilée.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Détection des navigateurs qui ne savent pas déformer le backdrop via un filtre SVG
  // (iOS Safari, Safari macOS, Firefox). Sur ceux-ci, on remplace la réfraction par
  // un verre dépoli classique (backdrop-filter blur), qui reste lisible et fluide.
  useEffect(() => {
    const ua = navigator.userAgent;
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isFirefox = /Firefox|FxiOS/.test(ua);
    const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(ua);
    const isAndroid = /Android/.test(ua);
    if (isIOS || isFirefox || isSafari || isAndroid) {
      document.documentElement.classList.add('glass-fallback');
    }
    return () => document.documentElement.classList.remove('glass-fallback');
  }, []);

  // Liens ancres absolus : valides depuis n'importe quelle page (pas seulement la home)
  const NAV_ITEMS: NavItem[] = [
    { label: 'Accueil', icon: Home, href: '/' },
    { label: 'Coaching', icon: Dumbbell, href: '/#coaching' },
    { label: 'Massage', icon: Sparkles, href: '/#massage' },
    { label: 'Blog', icon: BookOpen, href: '/blog' },
    { label: 'Créneaux', icon: CalendarClock, href: '/#creneaux' },
    { label: 'Instagram', icon: Instagram, href: CONTACT_INFO.instagram, external: true },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 md:hidden px-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      {/* Filtre SVG : déformation du contenu derrière la barre (réfraction liquid glass).
          Placé dans le conteneur fixe pour rester toujours dans le viewport. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <filter id="liquid-glass-distort" x="-20%" y="-30%" width="140%" height="160%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.024" numOctaves="1" seed="8" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div
        className={cn(
          'liquid-glass max-w-lg mx-auto px-2.5 sm:px-4 py-1.5 rounded-full transition-all duration-300',
          scrolled && 'is-scrolled'
        )}
      >
        <nav className="flex justify-between items-center max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === '/'
              ? pathname === '/'
              : item.href === '/blog'
                ? pathname.startsWith('/blog')
                : false;
            const className = cn(
              'nav-glass-item flex flex-1 flex-col items-center gap-0.5 px-0.5 py-1.5 rounded-xl transition-colors min-w-0',
              'active:scale-95',
              isActive && 'bg-white/15'
            );
            const content = (
              <>
                <item.icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight truncate max-w-full">{item.label}</span>
              </>
            );

            if (item.external) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label === "Instagram" ? "Instagram Sab-Fit" : item.label}
                  className={className}
                >
                  {content}
                </a>
              );
            }

            return (
              <Link key={item.label} href={item.href} className={className} aria-current={isActive ? 'page' : undefined}>
                {content}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
