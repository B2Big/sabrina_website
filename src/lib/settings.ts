/**
 * Réglages applicatifs persistés en base (table `settings`, clé/valeur).
 * Utilisé notamment pour l'interrupteur global « réservations fermées ».
 */
import { prisma } from '@/lib/db-services'

export const BOOKING_CLOSED_KEY = 'booking_closed'

/** Les réservations sont-elles globalement fermées ? */
export async function isBookingClosed(): Promise<boolean> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: BOOKING_CLOSED_KEY } })
    return row?.value === '1'
  } catch {
    // En cas d'erreur, on n'empêche pas la vente (fail-open)
    return false
  }
}

/** Ferme (true) ou rouvre (false) les réservations pour toutes les clientes. */
export async function setBookingClosed(closed: boolean): Promise<void> {
  const value = closed ? '1' : '0'
  await prisma.setting.upsert({
    where: { key: BOOKING_CLOSED_KEY },
    create: { key: BOOKING_CLOSED_KEY, value },
    update: { value },
  })
}
