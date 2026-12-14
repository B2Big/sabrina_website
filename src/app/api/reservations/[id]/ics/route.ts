import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db-services';
import { createIcsEvent } from '@/lib/ics';

/**
 * GET /api/reservations/[id]/ics
 * Sert le fichier iCalendar (.ics) du rendez-vous pour le bouton
 * « Ajouter à mon agenda » des emails de confirmation.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        startAt: true,
        endAt: true,
        serviceTitle: true,
      },
    });

    if (!reservation || !reservation.startAt || !reservation.endAt) {
      return new NextResponse('Rendez-vous introuvable', { status: 404 });
    }
    if (reservation.status === 'annule') {
      return new NextResponse('Rendez-vous annulé', { status: 410 });
    }

    const ics = createIcsEvent({
      start: reservation.startAt,
      end: reservation.endAt,
      title: `RDV Sab-Fit : ${reservation.serviceTitle}`,
      description: `Rendez-vous Sab-Fit — Réf ${reservation.id.slice(0, 8).toUpperCase()}`,
      location: 'Var (83) — à domicile ou en cabinet',
      uid: reservation.id,
    });

    return new NextResponse(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="rendez-vous-sab-fit.ics"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[ICS] Erreur génération .ics:', error);
    return new NextResponse('Erreur interne', { status: 500 });
  }
}
