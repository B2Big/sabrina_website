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
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Effets au scroll : masquer en descendant, réafficher en remontant,
  // et densifier le verre translucide une fois la page défilée.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (Math.abs(y - lastY) > 4) {
        setHidden(y > lastY && y > 80);
        lastY = y;
      }
    };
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
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 md:hidden px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]',
        'transition-transform duration-300 ease-out will-change-transform',
        hidden ? 'translate-y-[150%]' : 'translate-y-0'
      )}
    >
      <div
        className={cn(
          'max-w-md mx-auto px-4 py-2 rounded-full border transition-all duration-300',
          scrolled
            ? 'bg-white/50 backdrop-blur-2xl border-white/50 shadow-[0_10px_30px_rgba(15,23,42,0.18)]'
            : 'bg-white/30 backdrop-blur-xl border-white/40 shadow-[0_8px_24px_rgba(15,23,42,0.10)]'
        )}
      >
        <nav className="flex justify-between items-center max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const className = cn(
              'flex flex-1 flex-col items-center gap-1 px-1 py-2 rounded-xl transition-colors min-w-0',
              'text-slate-400 hover:text-slate-900 active:scale-95'
            );
            const content = (
              <>
                <item.icon className="w-6 h-6 shrink-0" />
                <span className="text-[9px] font-bold uppercase tracking-tight truncate max-w-full">{item.label}</span>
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
  );
}
