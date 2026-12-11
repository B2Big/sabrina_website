import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { DispoManager } from '@/components/dispo/dispo-manager';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Mes disponibilités | Sab-Fit',
  robots: { index: false, follow: false },
};

/**
 * Page de gestion des disponibilités SANS connexion admin.
 * L'accès est protégé par le jeton magique : /dispo?key=<DISPO_MAGIC_TOKEN>.
 * Sabrina garde le lien sur l'écran d'accueil de son téléphone.
 */
export default async function DispoPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  const { key } = await searchParams;
  const expected = process.env.DISPO_MAGIC_TOKEN;

  if (!expected || !key || key !== expected) {
    notFound();
  }

  return <DispoManager token={key} />;
}
