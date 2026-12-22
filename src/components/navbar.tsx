'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Dumbbell, Sparkles, CalendarClock, Instagram, BookOpen, Menu, X, ArrowUpRight } from 'lucide-react';
import { Button } from './ui/button';
import { CONTACT_INFO } from '@/data/content';
import { cn } from '@/lib/utils';
import { scrollToSection, smoothScrollTo, setPendingScroll, consumePendingScroll } from '@/lib/scroll-nav';

const MAIN_ITEMS = [
  { label: 'Coaching', icon: Dumbbell, href: '/#coaching' },
  { label: 'Massage', icon: Sparkles, href: '/#massage' },
  { label: 'Créneaux', icon: CalendarClock, href: '/#creneaux' },
];

const MENU_ITEMS = [
  { label: 'Blog & conseils', icon: BookOpen, href: '/blog' },
  { label: 'Instagram', icon: Instagram, href: CONTACT_INFO.instagram, external: true },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Atterrissage sur une ancre depuis une autre page (navigation SPA)
  useEffect(() => {
    if (pathname !== '/') return;
    const pending = consumePendingScroll();
    const hashId = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : null;
    const id = pending || hashId;
    if (!id) return;
    const timer = setTimeout(() => scrollToSection(id), 50);
    return () => clearTimeout(timer);
  }, [pathname]);

  // Préchargement des routes (navigation instantanée)
  useEffect(() => {
    router.prefetch('/blog');
    if (pathname !== '/') router.prefetch('/');
  }, [router, pathname]);

  useEffect(() => {
    if (menuOpen) router.prefetch('/blog');
  }, [menuOpen, router]);

  // Fermer le menu au clic extérieur / Échap
  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('touchstart', onClickOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('touchstart', onClickOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const goToHash = (e: React.MouseEvent, href: string) => {
    setMenuOpen(false);
    const id = href.slice(2);
    e.preventDefault();
    if (pathname === '/') {
      scrollToSection(id);
    } else {
      setPendingScroll(id);
      router.push('/');
    }
  };

  const goHome = (e: React.MouseEvent) => {
    setMenuOpen(false);
    if (pathname === '/') {
      e.preventDefault();
      smoothScrollTo(0, 0.25);
    }
  };

  return (
    <nav
      className="hidden md:flex fixed top-4 left-0 right-0 z-40 justify-center px-4 pointer-events-none"
      role="navigation"
      aria-label="Navigation principale"
      itemScope
      itemType="https://schema.org/SiteNavigationElement"
    >
      <div
        ref={menuRef}
        className="pointer-events-auto relative liquid-glass rounded-full px-2 py-2 flex items-center gap-1 md:gap-2 max-w-3xl w-full justify-between"
      >
        {/* Logo */}
        <Link
          href="/"
          onClick={goHome}
          className="nav-gloss nav-logo-gloss text-white px-5 py-2.5 rounded-lg font-black tracking-tight transition-transform hover:-translate-y-0.5 flex items-center shrink-0"
          itemProp="url"
          aria-label="Sab-Fit Coaching Fitness et Massage - Accueil"
        >
          <span itemProp="name">Sab-Fit</span>
          <span className="text-training">.</span>
        </Link>

        {/* Liens principaux — mêmes entrées que la barre mobile */}
        <ul className="flex items-center gap-0.5 md:gap-1 px-1" role="menubar">
          {MAIN_ITEMS.map((item) => {
            const isActive = item.href === '/' && pathname === '/';
            const className = cn(
              'nav-glass-item flex items-center gap-2 px-3 lg:px-4 py-2.5 text-sm font-semibold rounded-xl transition-all hover:brightness-110 whitespace-nowrap',
              isActive && 'bg-white/15'
            );

            if (item.href.startsWith('/#')) {
              return (
                <li key={item.label} role="none" itemProp="name">
                  <a
                    href={item.href}
                    onClick={(e) => goToHash(e, item.href)}
                    className={className}
                    role="menuitem"
                    itemProp="url"
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </a>
                </li>
              );
            }

            return (
              <li key={item.label} role="none" itemProp="name">
                <Link
                  href={item.href}
                  onClick={goHome}
                  className={className}
                  role="menuitem"
                  itemProp="url"
                  aria-current={isActive ? 'page' : undefined}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Actions : menu Plus (Blog + Instagram) + CTA Réserver */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="desktop-more-menu"
              aria-label={menuOpen ? 'Fermer le menu' : 'Plus de liens (Blog, Instagram)'}
              className={cn(
                'nav-glass-item flex items-center gap-2 px-3 lg:px-4 py-2.5 text-sm font-semibold rounded-xl transition-all hover:brightness-110 whitespace-nowrap',
                menuOpen && 'bg-white/15'
              )}
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              Plus
            </button>

            {menuOpen && (
              <div
                id="desktop-more-menu"
                className="absolute right-0 top-full mt-2 w-56 glass-menu rounded-2xl p-2 shadow-2xl z-50"
              >
                <nav aria-label="Menu secondaire" className="flex flex-col gap-1">
                  {MENU_ITEMS.map((item) => {
                    const isActive = item.href === '/blog' && pathname.startsWith('/blog');
                    const className = cn(
                      'nav-glass-item flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors min-h-[44px]',
                      isActive && 'bg-white/15'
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
                          <item.icon className="w-5 h-5 shrink-0" />
                          <span>{item.label}</span>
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
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            )}
          </div>

          <Button variant="training" size="sm" className="nav-gloss nav-cta-gloss rounded-lg px-5 lg:px-6 h-10 shadow-lg shadow-training/20 hover:-translate-y-0.5 transition-transform shrink-0" asChild>
            <a
              href="/#contact"
              onClick={(e) => goToHash(e, '/#contact')}
              className="flex items-center gap-2"
            >
              Réserver <ArrowUpRight className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </div>
    </nav>
  );
}
