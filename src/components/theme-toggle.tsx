'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#070d1a' : '#3B82F6');
}

export function ThemeToggle({ className, variant = 'glass' }: { className?: string; variant?: 'glass' | 'panel' }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    applyTheme(next);
    try {
      localStorage.setItem('sab-theme', next ? 'dark' : 'light');
    } catch {
      // stockage indisponible : le choix ne sera pas mémorisé
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode nuit'}
      aria-pressed={dark}
      title={dark ? 'Mode clair' : 'Mode nuit'}
      className={cn(
        variant === 'glass'
          ? 'nav-glass-item flex items-center justify-center rounded-lg w-10 h-10 shrink-0 border border-white/40 bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_8px_rgba(2,6,23,0.25)] backdrop-blur-sm transition-colors hover:bg-white/25 active:scale-95 touch-manipulation'
          : 'flex items-center justify-center rounded-xl w-10 h-10 shrink-0 border-2 border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 active:scale-95 touch-manipulation',
        className
      )}
    >
      {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
    </button>
  );
}
