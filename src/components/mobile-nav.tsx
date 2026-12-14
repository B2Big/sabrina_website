'use client';

import { Home, Dumbbell, Sparkles, Mail, BookOpen, CalendarClock } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const pathname = usePathname();

  // Liens ancres absolus : valides depuis n'importe quelle page (pas seulement la home)
  const NAV_ITEMS = [
    { label: 'Accueil', icon: Home, href: '/' },
    { label: 'Coaching', icon: Dumbbell, href: '/#coaching' },
    { label: 'Massage', icon: Sparkles, href: '/#massage' },
    { label: 'Créneaux', icon: CalendarClock, href: '/#creneaux' },
    { label: 'Blog', icon: BookOpen, href: '/blog' },
    { label: 'Contact', icon: Mail, href: '/#contact' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="bg-white/90 backdrop-blur-lg border-t border-slate-200 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <nav className="flex justify-between items-center max-w-md mx-auto">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 px-1 py-2 rounded-xl transition-colors min-w-0",
                "text-slate-400 hover:text-slate-900 active:scale-95"
              )}
            >
              <item.icon className="w-6 h-6 shrink-0" />
              <span className="text-[9px] font-bold uppercase tracking-tight truncate max-w-full">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
