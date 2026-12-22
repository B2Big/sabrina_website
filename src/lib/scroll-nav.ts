/**
 * Helpers de navigation par ancres (compatibles Lenis).
 */
export const PENDING_SCROLL_KEY = 'sab_pending_scroll';

type LenisLike = {
  scrollTo: (target: number | HTMLElement, opts?: Record<string, unknown>) => void;
};

export function smoothScrollTo(top: number, duration = 0.32) {
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (lenis) {
    lenis.scrollTo(top, { duration });
  } else {
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = window.matchMedia('(min-width: 768px)').matches ? 84 : 12;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  smoothScrollTo(top);
}

export function setPendingScroll(id: string) {
  try {
    sessionStorage.setItem(PENDING_SCROLL_KEY, id);
  } catch {
    // stockage indisponible : ignoré
  }
}

export function consumePendingScroll(): string | null {
  try {
    const id = sessionStorage.getItem(PENDING_SCROLL_KEY);
    if (id) sessionStorage.removeItem(PENDING_SCROLL_KEY);
    return id;
  } catch {
    return null;
  }
}
