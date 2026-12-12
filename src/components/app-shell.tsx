'use client';

import { usePathname } from 'next/navigation';
import { MobileNav } from '@/components/mobile-nav';
import InstallPrompt from '@/components/pwa/InstallPrompt';

/**
 * Chrome applicatif (navigation mobile, prompt d'installation PWA).
 * Masqué sur les outils internes (ex. /dispo) : Sabrina y accède sans
 * la navigation du site vitrine, pour une lisibilité maximale.
 */
export function AppShell() {
  const pathname = usePathname();
  const isInternalTool = pathname.startsWith('/dispo');

  if (isInternalTool) return null;

  return (
    <>
      <InstallPrompt />
      <MobileNav />
    </>
  );
}
