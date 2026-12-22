'use client';

import { useEffect, useRef, useState } from 'react';
import { Home, Dumbbell, Sparkles, CalendarClock, Instagram, BookOpen, Menu, X } from 'lucide-react';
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

// Entrées principales de la barre (les liens secondaires Blog + Instagram sont dans le menu burger)
const MAIN_ITEMS: NavItem[] = [
  { label: 'Accueil', icon: Home, href: '/' },
  { label: 'Coaching', icon: Dumbbell, href: '/#coaching' },
  { label: 'Massage', icon: Sparkles, href: '/#massage' },
  { label: 'Créneaux', icon: CalendarClock, href: '/#creneaux' },
];

const MENU_ITEMS: NavItem[] = [
  { label: 'Blog & conseils', icon: BookOpen, href: '/blog' },
  { label: 'Instagram', icon: Instagram, href: CONTACT_INFO.instagram, external: true },
];

type LenisLike = { scrollTo: (target: number | HTMLElement, opts?: Record<string, unknown>) => void };

function smoothScrollTo(top: number) {
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (lenis) {
    lenis.scrollTo(top, { duration: 0.8 });
  } else {
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = window.matchMedia('(min-width: 768px)').matches ? 84 : 12;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  smoothScrollTo(top);
}

export function MobileNav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  // Effet au scroll : la barre reste toujours visible, le verre se densifie
  // simplement une fois la page défilée.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fermer le menu au changement de page
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Atterrissage sur un ancre (ex. depuis /blog vers /#coaching) : applique l'offset navbar
  useEffect(() => {
    if (pathname !== '/' || !window.location.hash) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const timer = setTimeout(() => scrollToSection(id), 180);
    return () => clearTimeout(timer);
  }, [pathname]);

  // Fermer le menu avec Échap
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Fermer le menu au clic en dehors
  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('touchstart', onClickOutside);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('touchstart', onClickOutside);
    };
  }, [menuOpen]);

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

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] md:hidden px-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pointer-events-none">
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

      <div ref={menuRef} className="relative max-w-lg mx-auto pointer-events-auto">
        {/* Menu burger : Blog + Instagram */}
        {menuOpen && (
          <div id="mobile-more-menu" className="absolute right-0 bottom-full mb-2 w-56 liquid-glass rounded-2xl p-2 shadow-2xl">
            <nav aria-label="Menu secondaire" className="flex flex-col gap-1">
              {MENU_ITEMS.map((item) => {
                const isActive = item.href === '/blog' && pathname.startsWith('/blog');
                const className = cn(
                  'nav-glass-item flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors min-h-[44px] touch-manipulation select-none [-webkit-tap-highlight-color:transparent]',
                  isActive && 'bg-white/15'
                );
                const content = (
                  <>
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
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
                      onClick={() => setMenuOpen(false)}
                    >
                      {content}
                    </a>
                  );
                }
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={className}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {content}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <div
          className={cn(
            'liquid-glass mx-auto px-2.5 sm:px-4 py-1.5 rounded-full transition-[background,box-shadow] duration-300',
            scrolled && 'is-scrolled'
          )}
        >
          <nav className="flex justify-between items-center max-w-md mx-auto" aria-label="Navigation principale mobile">
            {MAIN_ITEMS.map((item) => {
              const isActive = item.href === '/' && pathname === '/';
              const className = cn(
                'nav-glass-item flex flex-1 flex-col items-center gap-0.5 px-0.5 py-1.5 rounded-xl transition-colors min-w-0 touch-manipulation select-none [-webkit-tap-highlight-color:transparent]',
                'active:scale-95',
                isActive && 'bg-white/15'
              );
              const isHash = item.href.startsWith('/#');
              if (isHash) {
                const sectionId = item.href.slice(2);
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => {
                      if (pathname === '/') {
                        e.preventDefault();
                        scrollToSection(sectionId);
                      }
                    }}
                    className={className}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <item.icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight truncate max-w-full">
                      {item.label}
                    </span>
                  </a>
                );
              }
              if (item.href === '/') {
                return (
                  <a
                    key={item.label}
                    href="/"
                    onClick={(e) => {
                      if (pathname === '/') {
                        e.preventDefault();
                        smoothScrollTo(0);
                      }
                    }}
                    className={className}
                    aria-current={pathname === '/' ? 'page' : undefined}
                  >
                    <item.icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight truncate max-w-full">
                      {item.label}
                    </span>
                  </a>
                );
              }
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={className}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <item.icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight truncate max-w-full">
                    {item.label}
                  </span>
                </Link>
              );
            })}

            {/* Burger : Blog + Instagram */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-more-menu"
              aria-label={menuOpen ? 'Fermer le menu' : 'Plus de liens (Blog, Instagram)'}
              className={cn(
                'nav-glass-item flex flex-1 flex-col items-center gap-0.5 px-0.5 py-1.5 rounded-xl transition-colors min-w-0 active:scale-95 touch-manipulation select-none [-webkit-tap-highlight-color:transparent]',
                menuOpen && 'bg-white/15'
              )}
            >
              {menuOpen ? (
                <X className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              ) : (
                <Menu className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              )}
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight truncate max-w-full">
                Plus
              </span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
