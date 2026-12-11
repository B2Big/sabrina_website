'use server'

import { prisma } from '@/lib/db-services'
import { revalidatePath } from 'next/cache'
import { buildLocalDateTime } from '@/lib/slots'

/**
 * Actions de la page /dispo — protégées par un jeton magique (DISPO_MAGIC_TOKEN).
 * Sabrina gère ses disponibilités SANS connexion admin : le jeton vit dans l'URL.
 */

function assertToken(token: string | undefined | null): void {
  const expected = process.env.DISPO_MAGIC_TOKEN
  if (!expected || !token || token !== expected) {
    throw new Error('Jeton invalide')
  }
}

function parseRange(start: string, end: string): { startAt: Date; endAt: Date } | null {
  const startAt = new Date(start)
  const endAt = new Date(end)
  if (isNaN(startAt.getTime()) || isNaN(endAt.getTime()) || endAt.getTime() <= startAt.getTime()) {
    return null
  }
  return { startAt, endAt }
}

export async function dispoGetData(token: string) {
  assertToken(token)

  const now = new Date()
  const horizon = new Date(now.getTime() + 60 * 24 * 3600 * 1000)

  const [availabilitySlots, unavailabilities, rules, reservations] = await Promise.all([
    prisma.availabilitySlot.findMany({
      where: { endAt: { gte: now }, startAt: { lte: horizon } },
      orderBy: { startAt: 'asc' },
    }),
    prisma.unavailability.findMany({
      where: { endAt: { gte: now }, startAt: { lte: horizon } },
      orderBy: { startAt: 'asc' },
    }),
    prisma.availabilityRule.findMany({
      where: { isActive: true },
      orderBy: { dayOfWeek: 'asc' },
    }),
    prisma.reservation.findMany({
      where: {
        AND: [
          { startAt: { not: null } },
          { startAt: { gte: now } },
          { startAt: { lte: horizon } },
          { status: { not: 'annule' } },
        ],
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        customerName: true,
        customerPhone: true,
        serviceTitle: true,
        totalAmount: true,
        paymentMethod: true,
        status: true,
        message: true,
      },
    }),
  ])

  return {
    availabilitySlots: availabilitySlots.map((s) => ({
      id: s.id,
      startAt: s.startAt.toISOString(),
      endAt: s.endAt.toISOString(),
    })),
    unavailabilities: unavailabilities.map((u) => ({
      id: u.id,
      startAt: u.startAt.toISOString(),
      endAt: u.endAt.toISOString(),
      reason: u.reason,
    })),
    rules: rules.map((r) => ({
      id: r.id,
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
    })),
    reservations: reservations.map((r) => ({
      id: r.id,
      startAt: r.startAt ? r.startAt.toISOString() : null,
      endAt: r.endAt ? r.endAt.toISOString() : null,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      serviceTitle: r.serviceTitle,
      totalAmount: r.totalAmount,
      paymentMethod: r.paymentMethod,
      status: r.status,
      message: r.message,
    })),
  }
}

/**
 * Bascule un créneau d'1 heure (ex. "09:00" → 09h-10h) pour un jour donné.
 * Ajoute le créneau proposé s'il n'existe pas, le retire sinon.
 * Refuse si l'heure chevauche une réservation existante.
 */
export async function dispoToggleHour(token: string, dateStr: string, hour: string) {
  assertToken(token)

  const startAt = buildLocalDateTime(dateStr, `${hour}:00`)
  if (!startAt) return { success: false, error: 'Heure invalide' }
  const endAt = new Date(startAt.getTime() + 3600 * 1000)

  // Déjà proposé ? → retirer
  const existing = await prisma.availabilitySlot.findFirst({
    where: { startAt, endAt },
  })
  if (existing) {
    await prisma.availabilitySlot.delete({ where: { id: existing.id } })
    revalidatePath('/')
    return { success: true, state: 'removed' }
  }

  // Vérifier qu'aucune réservation n'occupe cette heure
  const conflict = await prisma.reservation.findFirst({
    where: {
      AND: [
        { startAt: { not: null } },
        { startAt: { lt: endAt } },
        { endAt: { gt: startAt } },
        { status: { not: 'annule' } },
      ],
    },
    select: { id: true },
  })
  if (conflict) {
    return { success: false, error: 'Cette heure est déjà réservée par une cliente' }
  }

  await prisma.availabilitySlot.create({
    data: { startAt, endAt },
  })
  revalidatePath('/')
  return { success: true, state: 'added' }
}

export async function dispoAddSlot(token: string, start: string, end: string) {
  assertToken(token)
  const range = parseRange(start, end)
  if (!range) return { success: false, error: 'Créneau invalide' }

  await prisma.availabilitySlot.create({
    data: { startAt: range.startAt, endAt: range.endAt },
  })

  revalidatePath('/')
  return { success: true }
}

export async function dispoRemoveSlot(token: string, id: string) {
  assertToken(token)
  await prisma.availabilitySlot.deleteMany({ where: { id } })
  revalidatePath('/')
  return { success: true }
}

/** Ferme la journée choisie (indispo 08:00-20:00, heure locale de la coach). */
export async function dispoCloseDay(token: string, dateStr: string) {
  assertToken(token)
  const startAt = new Date(`${dateStr}T08:00:00`)
  const endAt = new Date(`${dateStr}T20:00:00`)
  if (isNaN(startAt.getTime())) return { success: false, error: 'Date invalide' }

  await prisma.unavailability.create({
    data: { startAt, endAt, reason: 'Journée fermée', source: 'admin' },
  })

  revalidatePath('/')
  return { success: true }
}

export async function dispoRemoveUnavailability(token: string, id: string) {
  assertToken(token)
  await prisma.unavailability.deleteMany({ where: { id } })
  revalidatePath('/')
  return { success: true }
}
