import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { prisma, getActivePromotions } from '@/lib/db-services';
import { parsePriceToNumber, applyPromotionDiscount } from '@/lib/pricing';
import { checkSlotBookable, releaseSlotLock, PENDING_PAYMENT_TTL_MINUTES } from '@/lib/booking';
import { checkoutSchema } from '@/lib/validations/schemas';
import { rateLimit, RateLimitConfigs, getClientIp, rateLimitExceededResponse } from '@/lib/rate-limit';
import { sendNotificationToSabrinaStripePending, sendConfirmationToCustomerStripePending } from '@/lib/resend';
import { isBookingClosed } from '@/lib/settings';
import { z } from 'zod';
import Stripe from 'stripe';

// IMPORTANT: Forcer le runtime Node.js pour Prisma
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    console.log('🛒 [CHECKOUT] Nouvelle requête');

    if (await isBookingClosed()) {
      return NextResponse.json(
        { error: 'Les réservations sont temporairement fermées. Merci de revenir bientôt.' },
        { status: 403 }
      );
    }

    // 🔒 RATE LIMITING : Protection contre les abus de checkout
    const clientIp = getClientIp(req);
    const rateLimitKey = `checkout:${clientIp}`;
    const rateLimitResult = rateLimit(rateLimitKey, RateLimitConfigs.CHECKOUT);

    if (!rateLimitResult.success) {
      console.warn(`🚫 Rate limit dépassé pour checkout depuis ${clientIp}`);
      return rateLimitExceededResponse(rateLimitResult.reset);
    }

    const body = await req.json();
    console.log('📦 [CHECKOUT] Données reçues');

    // 🔒 Validation Zod
    const { items, customerName, customerEmail, customerPhone, message, newsletter, slotStart, slotEnd, lockId } = checkoutSchema.parse(body);
    console.log('✅ [CHECKOUT] Validation OK -', items.length, 'service(s)');

    // 🔒 SÉCURITÉ : Récupérer les services (prix, mode de réservation, durée) depuis la base
    const serviceIds = items.map(item => item.id);
    console.log('🔍 [CHECKOUT] Recherche services DB:', serviceIds);

    const servicesFromDb = await prisma.service.findMany({
      where: {
        id: { in: serviceIds }
      },
      select: {
        id: true,
        title: true,
        category: true,
        price: true,
        description: true,
        bookingMode: true,
        durationMinutes: true
      }
    });

    console.log('📊 [CHECKOUT] Services trouvés:', servicesFromDb.length, '/', items.length);

    // Vérifier que tous les services existent
    if (servicesFromDb.length !== items.length) {
      console.error('❌ [CHECKOUT] Services manquants!');
      return NextResponse.json(
        { error: 'Certains services n\'existent pas' },
        { status: 404 }
      );
    }

    // Le créneau est requis sauf si TOUTES les prestations sont "sans créneau"
    const requiresSlot = servicesFromDb.some(s => s.bookingMode !== 'none');

    // Paiement en ligne interdit pour les prestations "sur place uniquement"
    if (servicesFromDb.some(s => s.bookingMode === 'slot_onsite')) {
      return NextResponse.json(
        { error: 'Cette prestation se règle uniquement sur place. Choisissez « Réserver uniquement ».' },
        { status: 400 }
      );
    }

    // 🔒 Créneau réservé (booking) : validation et vérification de disponibilité
    let validatedSlotStart: Date | null = null;
    let validatedSlotEnd: Date | null = null;

    if (requiresSlot || slotStart || slotEnd) {
      if (!slotStart || !slotEnd) {
        return NextResponse.json(
          { error: 'Veuillez choisir un créneau pour réserver.' },
          { status: 400 }
        );
      }

      validatedSlotStart = new Date(slotStart);
      validatedSlotEnd = new Date(slotEnd);

      if (isNaN(validatedSlotStart.getTime()) || isNaN(validatedSlotEnd.getTime())) {
        return NextResponse.json({ error: 'Créneau invalide' }, { status: 400 });
      }

      if (validatedSlotEnd.getTime() <= validatedSlotStart.getTime()) {
        return NextResponse.json({ error: 'Créneau invalide' }, { status: 400 });
      }

      // Le créneau est-il encore réservable ? (proposé + capacité, hors notre verrou)
      const check = await checkSlotBookable(validatedSlotStart, validatedSlotEnd, lockId);
      if (!check.ok) {
        return NextResponse.json(
          { error: check.reason || 'Ce créneau n\'est plus disponible. Veuillez en choisir un autre.' },
          { status: 409 }
        );
      }
    }

    // 🔒 Validation de la date si fournie
    let validatedServiceDate: Date | null = null;
    if (body.serviceDate) {
      const dateStr = String(body.serviceDate).trim();
      const parsedDate = new Date(dateStr);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: 'Date de rendez-vous invalide' },
          { status: 400 }
        );
      }
      // Vérifier que la date n'est pas dans le passé lointain (< 1900) ni trop loin (> 2030)
      const year = parsedDate.getFullYear();
      if (year < 1900 || year > 2030) {
        return NextResponse.json(
          { error: 'Date de rendez-vous hors limites' },
          { status: 400 }
        );
      }
      validatedServiceDate = parsedDate;
    }

    // Date utilisée pour les emails : le créneau choisi prime sur la date simple
    const finalRequestedDate = validatedSlotStart ?? validatedServiceDate;

    // 🔒 Prix cohérents avec l'affichage : charger les promos actives et appliquer les mêmes remises
    const activePromotions = await getActivePromotions();
    console.log('🏷️ [CHECKOUT] Promotions actives chargées:', activePromotions.length);

    // Créer un Map pour accès rapide
    const servicesMap = new Map(
      servicesFromDb.map(s => [s.id, s])
    );

    // Construire les line items avec les VRAIS prix de la DB, remise promo appliquée (même logique que page.tsx)
    const lineItems = items.map((item) => {
      const service = servicesMap.get(item.id);

      if (!service) {
        throw new Error(`Service ${item.id} introuvable`);
      }

      // Prix de base depuis la DB (format: "70 €" -> 70)
      const basePrice = parsePriceToNumber(service.price);

      if (isNaN(basePrice) || basePrice <= 0) {
        throw new Error(`Prix invalide pour ${service.title}`);
      }

      // Appliquer la remise promotionnelle si une promo active cible ce service
      const effectivePrice = applyPromotionDiscount(basePrice, activePromotions, service.id);

      if (effectivePrice !== basePrice) {
        console.log(`🏷️ [CHECKOUT] Promo appliquée sur ${service.title}: ${basePrice}€ -> ${effectivePrice}€`);
      }

      return {
        price_data: {
          currency: 'eur',
          product_data: {
            name: service.title,
            description: service.category,
          },
          unit_amount: Math.round(effectivePrice * 100), // Centimes
        },
        quantity: item.quantity,
      };
    });

    // Calculer le montant total
    const totalAmount = lineItems.reduce((sum, item) => {
      return sum + (item.price_data.unit_amount * item.quantity)
    }, 0);

    // Prix effectif par service (remise incluse) pour la réservation et les emails
    const effectivePrices = new Map(
      servicesFromDb.map(s => [
        s.id,
        applyPromotionDiscount(parsePriceToNumber(s.price), activePromotions, s.id)
      ])
    );

    // 💾 ÉTAPE 1: CRÉER LA RÉSERVATION EN BASE DE DONNÉES
    console.log('💾 [CHECKOUT] Création réservation...');
    
    const reservation = await prisma.reservation.create({
      data: {
        status: 'attente_paiement_sur_place',
        customerName: customerName,
        customerEmail: customerEmail,
        customerPhone: customerPhone,
        message: message?.trim() || null,
        serviceTitle: servicesFromDb.map(s => s.title).join(', '),
        servicePrice: effectivePrices.get(servicesFromDb[0].id) ?? 0,
        quantity: items.reduce((acc, item) => acc + item.quantity, 0),
        totalAmount: totalAmount / 100, // Convertir centimes -> euros
        paymentMethod: 'stripe',
        requestedDate: finalRequestedDate,
        startAt: validatedSlotStart,
        endAt: validatedSlotEnd,
        // TTL : si le paiement est abandonné, le créneau se libère tout seul
        holdExpiresAt: validatedSlotStart
          ? new Date(Date.now() + PENDING_PAYMENT_TTL_MINUTES * 60000)
          : null,
      }
    });

    // Le créneau est désormais porté par la réservation : libérer le verrou temporaire
    await releaseSlotLock(lockId);

    console.log('✅ [CHECKOUT] Réservation créée:', reservation.id.substring(0,8)+'...');

    // 📧 EMAILS INSTANTANÉS - Thème BLEU Stripe (Double Déclencheur - Étape 1)
    // Différencié du thème Orange "Sur Place" pour identification rapide
    try {
      // Email à Sabrina (notification admin - BLEU Stripe)
      await sendNotificationToSabrinaStripePending({
        reservationId: reservation.id,
        customerName: customerName,
        customerEmail: customerEmail,
        customerPhone: customerPhone,
        services: servicesFromDb.map(s => ({
          title: s.title,
          price: String(effectivePrices.get(s.id) ?? parsePriceToNumber(s.price)),
          quantity: items.find(i => i.id === s.id)?.quantity || 1
        })),
        total: (totalAmount / 100).toFixed(2),
        message: message || null,
        requestedDate: finalRequestedDate,
        slot: validatedSlotStart && validatedSlotEnd ? { start: validatedSlotStart, end: validatedSlotEnd } : null,
      });
      console.log('📧 [CHECKOUT] Email BLEU Stripe envoyé à Sabrina');

      // Email au client (confirmation demande - BLEU Stripe)
      await sendConfirmationToCustomerStripePending({
        customerName: customerName,
        customerEmail: customerEmail,
        reservationId: reservation.id,
        services: servicesFromDb.map(s => ({
          title: s.title,
          price: String(effectivePrices.get(s.id) ?? parsePriceToNumber(s.price)),
          quantity: items.find(i => i.id === s.id)?.quantity || 1
        })),
        total: (totalAmount / 100).toFixed(2),
        message: message?.trim() || null,
        requestedDate: finalRequestedDate,
        slot: validatedSlotStart && validatedSlotEnd ? { start: validatedSlotStart, end: validatedSlotEnd } : null,
      });
      console.log('📧 [CHECKOUT] Email BLEU Stripe envoyé au client');
    } catch (emailError) {
      console.error('❌ [CHECKOUT] Erreur envoi email BLEU Stripe:', emailError);
      // Non bloquant - on continue même si l'email échoue
    }

    // Créer la session Stripe
    const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';
    console.log('💳 [CHECKOUT] Création session Stripe...');

    // Déterminer les méthodes de paiement selon la préférence
    const preferredMethod = body.preferredMethod;
    let paymentMethodTypes: Stripe.Checkout.SessionCreateParams.PaymentMethodType[];
    
    if (preferredMethod === 'klarna') {
      // Uniquement Klarna pour le bouton "Payer en 3x"
      paymentMethodTypes = ['klarna'];
      console.log('💳 [CHECKOUT] Mode paiement: KLANRA 3x uniquement');
    } else {
      // Toutes les méthodes disponibles
      paymentMethodTypes = ['card', 'paypal', 'klarna'];
      console.log('💳 [CHECKOUT] Mode paiement: Toutes méthodes');
    }

    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create({
        payment_method_types: paymentMethodTypes,
        line_items: lineItems,
        mode: 'payment',
        success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?canceled=true#contact`,

        // Pré-remplir l'email client sur la page Stripe
        customer_email: customerEmail,

        // 📧 Champ personnalisé : Newsletter
        custom_fields: [
          {
            key: 'newsletter_consent',
            label: {
              type: 'custom',
              custom: 'Recevoir nos offres par email'
            },
            type: 'dropdown',
            dropdown: {
              options: [
                { label: 'Oui, je m\'abonne', value: 'yes' },
                { label: 'Non merci', value: 'no' }
              ]
            },
            optional: true
          }
        ],

        // Lier aussi le PaymentIntent à la réservation (utile pour payment_intent.payment_failed)
        payment_intent_data: {
          metadata: {
            reservation_id: reservation.id,
          },
        },

        // 💾 Lier la session Stripe à notre réservation
        metadata: {
          reservation_id: reservation.id,
          item_count: items.length.toString(),
          total_amount: (totalAmount / 100).toFixed(2),
          service_ids: serviceIds.join(','),
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          customer_message: message?.substring(0, 500) || '',
          newsletter_optin: newsletter ? 'yes' : 'no',
          slot_start: validatedSlotStart ? validatedSlotStart.toISOString() : '',
          slot_end: validatedSlotEnd ? validatedSlotEnd.toISOString() : '',
        }
      });
    } catch (stripeError) {
      // Aucune session Stripe ne pourra libérer cette réservation : on la supprime
      await prisma.reservation.delete({ where: { id: reservation.id } }).catch(() => {});
      throw stripeError;
    }

    // 💾 ÉTAPE 2: METTRE À JOUR LA RÉSERVATION AVEC LE SESSION ID STRIPE
    await prisma.reservation.update({
      where: { id: reservation.id },
      data: { stripeSessionId: session.id }
    });

    console.log('✅ [CHECKOUT] Session Stripe créée');

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('❌ [CHECKOUT] Erreur');

    // Erreur de validation Zod
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 }
      );
    }

    // Ne pas exposer les détails techniques en production
    const isDev = process.env.NODE_ENV === 'development';

    if (error instanceof Error) {
      return NextResponse.json(
        { error: isDev ? error.message : 'Erreur lors du paiement' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Erreur interne lors du paiement' },
      { status: 500 }
    );
  }
}
