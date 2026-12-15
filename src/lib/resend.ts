import { Resend } from 'resend';
import { buildIcsAttachment } from './ics';

// Initialiser Resend avec la clé API
export const resend = new Resend(process.env.RESEND_API_KEY);

// Email de Sabrina (destinataire des notifications)
export const SABRINA_EMAIL = 'sabcompan8306@gmail.com';

// Email d'expédition
// Le domaine sab-fit.com est maintenant vérifié sur Resend
export const FROM_EMAIL = 'contact@sab-fit.com';

// ============================================
// UTILITAIRES
// ============================================

// Échapper les caractères HTML pour éviter les injections XSS dans les emails
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Formatage des prix
function formatPrice(price: string | number): string {
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (!Number.isFinite(num)) return '0,00';
  return num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Envoi Resend avec vérification de l'erreur applicative.
 * Le SDK v6 retourne `{ data, error }` SANS lever d'exception : sans ce test,
 * un email rejeté (domaine, quota, clé) passait pour « envoyé ».
 */
async function sendEmail(params: Parameters<typeof resend.emails.send>[0]): Promise<Awaited<ReturnType<typeof resend.emails.send>>> {
  const result = await resend.emails.send(params);
  if (result.error) {
    console.error('[RESEND] Échec d\'envoi :', result.error.message);
    throw new Error(`Resend: ${result.error.message}`);
  }
  return result;
}

export type EmailSlot = { start: Date; end: Date };

const APP_URL = (process.env.NEXT_PUBLIC_URL || 'https://www.sab-fit.com').replace(/\/$/, '');

/** URL publique du fichier .ics d'une réservation (bouton « Ajouter à mon agenda »). */
export function buildIcsUrl(reservationId: string): string {
  return `${APP_URL}/api/reservations/${encodeURIComponent(reservationId)}/ics`;
}

function formatTimeParis(d: Date): string {
  return d.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  });
}

function formatDateParis(d: Date): string {
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Europe/Paris',
  });
}

/**
 * Formate un créneau (ou une date) pour les emails :
 * - date seule : "lundi 14 septembre 2026"
 * - date + heure : "lundi 14 septembre 2026 à 10h00"
 * - plage complète : "lundi 14 septembre 2026 de 10h00 à 11h00" (heure de Paris)
 */
function formatSlotInfo(value: string | Date | EmailSlot | null | undefined): string | null {
  if (!value) return null;

  if (value instanceof Date || typeof value === 'string') {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return null;
    const datePart = formatDateParis(d);
    const hasTime = d.getUTCHours() !== 0 || d.getUTCMinutes() !== 0;
    return hasTime ? `${datePart} à ${formatTimeParis(d)}` : datePart;
  }

  const start = value.start;
  const end = value.end;
  if (!(start instanceof Date) || isNaN(start.getTime())) return null;

  const datePart = formatDateParis(start);
  const hasTime = start.getUTCHours() !== 0 || start.getUTCMinutes() !== 0;
  if (!hasTime) return datePart;

  if (end instanceof Date && !isNaN(end.getTime()) && end.getTime() > start.getTime()) {
    return `${datePart} de ${formatTimeParis(start)} à ${formatTimeParis(end)}`;
  }
  return `${datePart} à ${formatTimeParis(start)}`;
}

/** Bouton « Ajouter à mon agenda » (lien vers le .ics servi par l'app). */
function agendaButtonHtml(reservationId: string, bg: string): string {
  return `
    <div style="margin-top: 12px;">
      <a href="${buildIcsUrl(reservationId)}"
         style="display: inline-block; background: ${bg}; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">
        📅 Ajouter à mon agenda
      </a>
    </div>
  `;
}

/** Bloc rappel des besoins / objectifs saisis par le client (si renseignés). */
function needsBoxHtml(message?: string | null): string {
  const safe = message ? escapeHtml(message).trim() : '';
  if (!safe) return '';
  return `
    <div style="background: #f8fafc; border-left: 4px solid #94a3b8; padding: 15px; margin: 20px 0;">
      <strong style="color: #1e293b;">📝 Vos besoins / objectifs :</strong>
      <p style="margin: 8px 0 0 0; color: #475569; line-height: 1.6; white-space: pre-wrap;">${safe}</p>
    </div>
  `;
}

// ============================================
// FLUX 1: PAIEMENT SUR PLACE
// ============================================

/**
 * Email au CLIENT - Confirmation réservation "Paiement sur place"
 * Thème: 🟠 Orange (attention)
 */
export async function sendConfirmationToCustomerSurPlace({
  customerName,
  customerEmail,
  reservationId,
  services,
  total,
  message,
  requestedDate,
  slot,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  requestedDate?: string | Date | null;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [SUR PLACE] Email confirmation client:", customerEmail);
  
  const safeName = escapeHtml(customerName);
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot ?? requestedDate);

  // Pièce jointe .ics si un créneau précis a été réservé
  const attachments = slot
    ? [
        buildIcsAttachment({
          start: slot.start,
          end: slot.end,
          title: `RDV Sab-Fit : ${services.map(s => s.title).join(' + ')}`,
          description: `Rendez-vous Sab-Fit — Réf ${reservationId.slice(0, 8).toUpperCase()}`,
          location: 'Var (83) — à domicile ou en cabinet',
          uid: reservationId,
        }),
      ]
    : undefined;

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #f59e0b;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #f59e0b; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong style="color: #1e293b;">${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #1e293b;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Orange -->
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">⏳ Réservation Enregistrée</h1>
            <p style="margin: 10px 0 0 0; color: #fef3c7; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>

          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>

            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre réservation a bien été enregistrée. Voici les détails :
            </p>

            <!-- Détails Service -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">📋 Prestations réservées :</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Total estimé :</span>
                <span style="font-size: 20px; font-weight: bold; color: #1e293b;">${safeTotal} €</span>
              </div>
            </div>

            <!-- ⚠️ INFO IMPORTANTE - Paiement sur place -->
            <div style="background: #fef3c7; border: 2px solid #f59e0b; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 10px 0; color: #92400e; font-size: 18px;">💳 Paiement sur place</h3>
              <p style="margin: 0; color: #92400e; font-size: 15px; line-height: 1.5;">
                Le règlement de <strong>${safeTotal} €</strong> se fera <strong>directement lors de votre rendez-vous</strong>.
              </p>
              <p style="margin: 10px 0 0 0; color: #92400e; font-size: 14px;">
                ✅ Moyens acceptés : Espèces, Carte bancaire, PayPal, Klarna 3x
              </p>
            </div>

            ${slotInfo ? `
            <div style="background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin: 20px 0;">
              <strong style="color: #0c4a6e;">📅 Votre rendez-vous :</strong>
              <span style="color: #0c4a6e; margin-left: 10px;">${slotInfo}</span>
              ${slot ? agendaButtonHtml(reservationId, '#0284c7') : ''}
            </div>
            ` : ''}

            ${needsBoxHtml(message)}

            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin-top: 25px;">
              <strong>Sabrina</strong> vous contactera sous <strong>24h</strong> pour confirmer votre rendez-vous.
            </p>

            <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin-top: 20px; text-align: center;">
              <p style="margin: 0; color: #166534; font-size: 14px;">
                💪 Merci de votre confiance !
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit - Coaching & Bien-être<br>
              <a href="https://www.sab-fit.com" style="color: #3b82f6; text-decoration: none;">www.sab-fit.com</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `⏳ Réservation enregistrée - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
      attachments,
    });
    console.log("✅ Email client [SUR PLACE] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email client [SUR PLACE]:", error);
    throw error;
  }
}

/**
 * Email au PROPRIÉTAIRE - Notification "Paiement sur place"
 * Thème: 🟠 Orange (à percevoir)
 */
export async function sendNotificationToSabrinaSurPlace({
  reservationId,
  customerName,
  customerEmail,
  customerPhone,
  services,
  total,
  message,
  requestedDate,
  slot,
}: {
  reservationId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  requestedDate?: string | Date | null;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [SUR PLACE] Email notification Sabrina:", SABRINA_EMAIL);
  
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail);
  const safePhone = escapeHtml(customerPhone);
  const safeMessage = message ? escapeHtml(message) : '';
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot ?? requestedDate);

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #f59e0b;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #f59e0b; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong>${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #1e293b;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Orange -->
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">🔔 Nouvelle Réservation</h1>
            <p style="margin: 10px 0 0 0; color: #fef3c7; font-size: 14px;">Paiement sur place</p>
          </div>

          <div style="padding: 30px;">
            
            <!-- ⚠️ ALERTE PAIEMENT -->
            <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 10px; padding: 20px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 10px 0; color: #92400e; font-size: 16px;">💳 Mode de règlement choisi</h3>
              <p style="margin: 0; color: #92400e; font-size: 15px; font-weight: bold;">
                Paiement direct lors du rendez-vous
              </p>
              <p style="margin: 5px 0 0 0; color: #92400e; font-size: 14px;">
                À percevoir: <strong>${safeTotal} €</strong>
              </p>
            </div>

            <!-- Infos Client -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">👤 Informations Client</h3>
              
              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Nom</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">${safeName}</div>
              </div>

              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Email</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="mailto:${safeEmail}" style="color: #3b82f6; text-decoration: none;">${safeEmail}</a>
                </div>
              </div>

              <div style="margin-bottom: 0;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Téléphone</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="tel:${safePhone}" style="color: #3b82f6; text-decoration: none;">📞 ${safePhone}</a>
                </div>
              </div>
            </div>

            <!-- Infos Service -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">📋 Prestations</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Total à percevoir:</span>
                <span style="font-size: 24px; font-weight: bold; color: #f59e0b;">${safeTotal} €</span>
              </div>
            </div>

            ${slotInfo ? `
            <div style="background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin-bottom: 20px;">
              <strong style="color: #0c4a6e;">📅 Rendez-vous :</strong>
              <span style="color: #0c4a6e; margin-left: 10px;">${slotInfo}</span>
            </div>
            ` : ''}

            ${safeMessage ? `
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px;">
              <h3 style="margin: 0 0 10px 0; color: #1e293b; font-size: 16px;">💬 Message du client</h3>
              <p style="margin: 0; color: #475569; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>
            </div>
            ` : ''}

            <!-- Action Button -->
            <div style="text-align: center; margin-top: 30px;">
              <a href="mailto:${safeEmail}?subject=Re: Votre réservation Sab-Fit - Réf ${reservationId.slice(0, 8)}" 
                 style="display: inline-block; background: #3b82f6; color: white; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 16px;">
                📧 Répondre au client
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit Dashboard | Réf: ${reservationId}<br>
              <a href="https://www.sab-fit.com/admin" style="color: #3b82f6; text-decoration: none;">Gérer les réservations</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: SABRINA_EMAIL,
      subject: `🔔 Nouvelle réservation - Paiement sur place - ${safeName} - ${safeTotal}€`,
      html,
    });
    console.log("✅ Email Sabrina [SUR PLACE] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email Sabrina [SUR PLACE]:", error);
    throw error;
  }
}

// ============================================
// FLUX 2: PAIEMENT EN LIGNE (STRIPE)
// ============================================

/**
 * Email au CLIENT - Confirmation "Payé" (Bundle Reçu + Confirmation)
 * Thème: 🟢 Vert (succès)
 */
export async function sendConfirmationToCustomerPaye({
  customerName,
  customerEmail,
  reservationId,
  services,
  total,
  message,
  stripeReceiptUrl,
  paidAt,
  slot,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  stripeReceiptUrl: string | null;
  paidAt: Date;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [PAYÉ] Email confirmation client:", customerEmail);
  
  const safeName = escapeHtml(customerName);
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot);
  const paidDateStr = new Date(paidAt).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Pièce jointe .ics si un créneau précis a été réservé
  const attachments = slot
    ? [
        buildIcsAttachment({
          start: slot.start,
          end: slot.end,
          title: `RDV Sab-Fit : ${services.map(s => s.title).join(' + ')}`,
          description: `Rendez-vous Sab-Fit — Réf ${reservationId.slice(0, 8).toUpperCase()}`,
          location: 'Var (83) — à domicile ou en cabinet',
          uid: reservationId,
        }),
      ]
    : undefined;

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #10b981;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #10b981; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong style="color: #1e293b;">${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #10b981;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Vert -->
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">✅ Réservation Confirmée & Payée</h1>
            <p style="margin: 10px 0 0 0; color: #d1fae5; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>

          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>

            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre paiement a été reçu et votre réservation est confirmée ! 🎉
            </p>

            ${slotInfo ? `
            <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
              <strong style="color: #065f46;">📅 Votre rendez-vous :</strong>
              <span style="color: #065f46; margin-left: 10px;">${slotInfo}</span>
              ${slot ? agendaButtonHtml(reservationId, '#10b981') : ''}
            </div>
            ` : ''}

            ${needsBoxHtml(message)}

            <!-- 🧾 REÇU STRIPE -->
            <div style="background: #ecfdf5; border: 2px solid #10b981; padding: 25px; border-radius: 12px; margin: 25px 0; text-align: center;">
              <div style="font-size: 40px; margin-bottom: 10px;">🧾</div>
              <h3 style="margin: 0 0 10px 0; color: #065f46; font-size: 18px;">Votre Reçu</h3>
              <p style="margin: 0 0 15px 0; color: #065f46; font-size: 14px;">
                Montant payé: <strong style="font-size: 18px;">${safeTotal} €</strong><br>
                Date: ${paidDateStr}
              </p>
              ${stripeReceiptUrl ? `
              <a href="${stripeReceiptUrl}" 
                 style="display: inline-block; background: #10b981; color: white; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 15px; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);">
                📄 Télécharger le reçu Stripe
              </a>
              ` : '<p style="color: #065f46; font-size: 13px;">Reçu disponible dans votre compte Stripe</p>'}
            </div>

            <!-- Détails Réservation -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">✅ Détails de votre réservation</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Payé:</span>
                <span style="font-size: 22px; font-weight: bold; color: #10b981;">${safeTotal} € ✅</span>
              </div>
            </div>

            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin-top: 25px;">
              <strong>Sabrina</strong> vous contactera sous <strong>24h</strong> pour organiser votre rendez-vous.
            </p>

            <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin-top: 20px; text-align: center;">
              <p style="margin: 0; color: #166534; font-size: 14px;">
                💪 Merci de votre confiance ! À très bientôt !
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit - Coaching & Bien-être<br>
              <a href="https://www.sab-fit.com" style="color: #3b82f6; text-decoration: none;">www.sab-fit.com</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `✅ Réservation confirmée & payée - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
      attachments,
    });
    console.log("✅ Email client [PAYÉ] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email client [PAYÉ]:", error);
    throw error;
  }
}

/**
 * Email au PROPRIÉTAIRE - Notification "Réservation Payée"
 * Thème: 🟢 Vert (paiement reçu)
 */
export async function sendNotificationToSabrinaPaye({
  reservationId,
  customerName,
  customerEmail,
  customerPhone,
  services,
  total,
  message,
  stripePaymentId,
  paidAt,
  slot,
}: {
  reservationId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  stripePaymentId: string;
  paidAt: Date;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [PAYÉ] Email notification Sabrina:", SABRINA_EMAIL);
  
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail);
  const safePhone = escapeHtml(customerPhone);
  const safeMessage = message ? escapeHtml(message) : '';
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot);
  const paidDateStr = new Date(paidAt).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #10b981;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #10b981; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong>${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #10b981;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Vert -->
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">✅ Réservation Confirmée & Payée</h1>
            <p style="margin: 10px 0 0 0; color: #d1fae5; font-size: 14px;">Paiement en ligne reçu</p>
          </div>

          <div style="padding: 30px;">
            
            ${slotInfo ? `
            <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin-bottom: 20px;">
              <strong style="color: #065f46;">📅 Rendez-vous client :</strong>
              <span style="color: #065f46; margin-left: 10px;">${slotInfo}</span>
            </div>
            ` : ''}

            <!-- ✅ ALERTE PAIEMENT REÇU -->
            <div style="background: #ecfdf5; border: 2px solid #10b981; border-radius: 10px; padding: 20px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 10px 0; color: #065f46; font-size: 18px;">✅ Paiement en ligne reçu (Stripe)</h3>
              <p style="margin: 5px 0; color: #065f46; font-size: 15px;">
                <strong>Montant:</strong> ${safeTotal} €
              </p>
              <p style="margin: 5px 0; color: #065f46; font-size: 14px;">
                <strong>Transaction:</strong> <code style="background: rgba(255,255,255,0.5); padding: 2px 6px; border-radius: 4px;">${stripePaymentId}</code>
              </p>
              <p style="margin: 5px 0 0 0; color: #065f46; font-size: 14px;">
                <strong>Date:</strong> ${paidDateStr}
              </p>
            </div>

            <!-- Infos Client -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">👤 Informations Client</h3>
              
              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Nom</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">${safeName}</div>
              </div>

              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Email</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="mailto:${safeEmail}" style="color: #3b82f6; text-decoration: none;">${safeEmail}</a>
                </div>
              </div>

              <div style="margin-bottom: 0;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Téléphone</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="tel:${safePhone}" style="color: #3b82f6; text-decoration: none;">📞 ${safePhone}</a>
                </div>
              </div>
            </div>

            <!-- Infos Service -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">📋 Prestations</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Payé:</span>
                <span style="font-size: 24px; font-weight: bold; color: #10b981;">${safeTotal} € ✅</span>
              </div>
            </div>

            ${safeMessage ? `
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px;">
              <h3 style="margin: 0 0 10px 0; color: #1e293b; font-size: 16px;">💬 Message du client</h3>
              <p style="margin: 0; color: #475569; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>
            </div>
            ` : ''}

            <!-- Action Button -->
            <div style="text-align: center; margin-top: 30px;">
              <a href="mailto:${safeEmail}?subject=Re: Votre réservation confirmée Sab-Fit - Réf ${reservationId.slice(0, 8)}" 
                 style="display: inline-block; background: #10b981; color: white; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);">
                📧 Contacter le client
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit Dashboard | Réf: ${reservationId}<br>
              <a href="https://www.sab-fit.com/admin" style="color: #3b82f6; text-decoration: none;">Gérer les réservations</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: SABRINA_EMAIL,
      subject: `✅ Réservation PAYÉE - ${safeName} - ${safeTotal}€ ✅`,
      html,
    });
    console.log("✅ Email Sabrina [PAYÉ] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email Sabrina [PAYÉ]:", error);
    throw error;
  }
}

// ============================================
// FLUX 3: PAIEMENT STRIPE (En attente)
// Thème: 🔵 Bleu (Stripe)
// ============================================

/**
 * Email au CLIENT - Confirmation réservation "Paiement Stripe en attente"
 * Thème: 🔵 Bleu (Stripe) - Différencié du sur place
 */
export async function sendConfirmationToCustomerStripePending({
  customerName,
  customerEmail,
  reservationId,
  services,
  total,
  message,
  requestedDate,
  slot,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  requestedDate?: string | Date | null;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [STRIPE PENDING] Email confirmation client:", customerEmail);
  
  const safeName = escapeHtml(customerName);
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot ?? requestedDate);

  // Pièce jointe .ics si un créneau précis a été réservé
  const attachments = slot
    ? [
        buildIcsAttachment({
          start: slot.start,
          end: slot.end,
          title: `RDV Sab-Fit : ${services.map(s => s.title).join(' + ')}`,
          description: `Rendez-vous Sab-Fit — Réf ${reservationId.slice(0, 8).toUpperCase()}`,
          location: 'Var (83) — à domicile ou en cabinet',
          uid: reservationId,
        }),
      ]
    : undefined;

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #3B82F6;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #3B82F6; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong style="color: #1e293b;">${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #1e293b;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Bleu Stripe -->
          <div style="background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">💳 Réservation Stripe</h1>
            <p style="margin: 10px 0 0 0; color: #DBEAFE; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>

          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>

            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre réservation a bien été enregistrée. <strong>Il ne vous reste plus qu'à finaliser le paiement sécurisé via Stripe.</strong>
            </p>

            <!-- Détails Service -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">📋 Prestations réservées :</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Total :</span>
                <span style="font-size: 20px; font-weight: bold; color: #1e293b;">${safeTotal} €</span>
              </div>
            </div>

            <!-- 🔵 INFO IMPORTANTE - Paiement Stripe -->
            <div style="background: #DBEAFE; border: 2px solid #3B82F6; padding: 20px; border-radius: 10px; margin: 20px 0;">
              <h3 style="margin: 0 0 10px 0; color: #1E40AF; font-size: 18px;">💳 Finalisez votre paiement</h3>
              <p style="margin: 0; color: #1E40AF; font-size: 15px; line-height: 1.5;">
                Vous allez être redirigé vers <strong>Stripe</strong> pour effectuer le paiement sécurisé de <strong>${safeTotal} €</strong>.
              </p>
              <p style="margin: 10px 0 0 0; color: #1E40AF; font-size: 14px;">
                ✅ Paiement sécurisé : CB, PayPal, ou Klarna 3x sans frais
              </p>
            </div>

            ${slotInfo ? `
            <div style="background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin: 20px 0;">
              <strong style="color: #0c4a6e;">📅 Rendez-vous :</strong>
              <span style="color: #0c4a6e; margin-left: 10px;">${slotInfo}</span>
              ${slot ? agendaButtonHtml(reservationId, '#0284c7') : ''}
            </div>
            ` : ''}

            ${needsBoxHtml(message)}

            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin-top: 25px;">
              Une fois le paiement confirmé, vous recevrez un <strong>email de confirmation avec votre reçu</strong>.
            </p>

            <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin-top: 20px; text-align: center;">
              <p style="margin: 0; color: #166534; font-size: 14px;">
                💪 Merci de votre confiance !
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit - Coaching & Bien-être<br>
              <a href="https://www.sab-fit.com" style="color: #3b82f6; text-decoration: none;">www.sab-fit.com</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `💳 Finalisez votre paiement - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
      attachments,
    });
    console.log("✅ Email client [STRIPE PENDING] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email client [STRIPE PENDING]:", error);
    throw error;
  }
}

/**
 * Email au PROPRIÉTAIRE - Notification "Nouvelle réservation Stripe"
 * Thème: 🔵 Bleu (Stripe)
 */
export async function sendNotificationToSabrinaStripePending({
  reservationId,
  customerName,
  customerEmail,
  customerPhone,
  services,
  total,
  message,
  requestedDate,
  slot,
}: {
  reservationId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  services: Array<{ title: string; price: string; quantity: number }>;
  total: string | number;
  message?: string | null;
  requestedDate?: string | Date | null;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [STRIPE PENDING] Email notification Sabrina:", SABRINA_EMAIL);
  
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail);
  const safePhone = escapeHtml(customerPhone);
  const safeMessage = message ? escapeHtml(message) : '';
  const safeTotal = formatPrice(total);
  const slotInfo = formatSlotInfo(slot ?? requestedDate);

  const servicesHTML = services.map(s => `
    <div style="background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border-left: 3px solid #3B82F6;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="background: #3B82F6; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: bold; margin-right: 8px;">${s.quantity}x</span>
          <strong>${escapeHtml(s.title)}</strong>
        </div>
        <span style="font-weight: bold; color: #1e293b;">${formatPrice(s.price)} €</span>
      </div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Header Bleu Stripe -->
          <div style="background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">💳 Nouvelle Réservation Stripe</h1>
            <p style="margin: 10px 0 0 0; color: #DBEAFE; font-size: 14px;">En attente de paiement</p>
          </div>

          <div style="padding: 30px;">
            
            <!-- 🔵 ALERTE PAIEMENT EN ATTENTE -->
            <div style="background: #DBEAFE; border: 2px solid #3B82F6; border-radius: 10px; padding: 20px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 10px 0; color: #1E40AF; font-size: 18px;">⏳ Paiement Stripe en cours</h3>
              <p style="margin: 0; color: #1E40AF; font-size: 15px;">
                Le client a choisi le paiement en ligne. <strong>La réservation sera confirmée après validation du paiement.</strong>
              </p>
              <p style="margin: 10px 0 0 0; color: #1E40AF; font-size: 14px;">
                Montant attendu: <strong>${safeTotal} €</strong>
              </p>
            </div>

            <!-- Infos Client -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">👤 Informations Client</h3>
              
              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Nom</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">${safeName}</div>
              </div>

              <div style="margin-bottom: 12px;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Email</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="mailto:${safeEmail}" style="color: #3b82f6; text-decoration: none;">${safeEmail}</a>
                </div>
              </div>

              <div style="margin-bottom: 0;">
                <strong style="color: #64748b; font-size: 12px; text-transform: uppercase;">Téléphone</strong>
                <div style="color: #1e293b; font-size: 16px; font-weight: 600;">
                  <a href="tel:${safePhone}" style="color: #3b82f6; text-decoration: none;">📞 ${safePhone}</a>
                </div>
              </div>
            </div>

            <!-- Infos Service -->
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">📋 Prestations</h3>
              ${servicesHTML}
              <div style="border-top: 2px solid #e2e8f0; margin-top: 15px; padding-top: 15px; text-align: right;">
                <span style="font-size: 14px; color: #64748b; margin-right: 10px;">Total à percevoir:</span>
                <span style="font-size: 24px; font-weight: bold; color: #3B82F6;">${safeTotal} €</span>
              </div>
            </div>

            ${slotInfo ? `
            <div style="background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin-bottom: 20px;">
              <strong style="color: #0c4a6e;">📅 Rendez-vous :</strong>
              <span style="color: #0c4a6e; margin-left: 10px;">${slotInfo}</span>
            </div>
            ` : ''}

            ${safeMessage ? `
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px;">
              <h3 style="margin: 0 0 10px 0; color: #1e293b; font-size: 16px;">💬 Message du client</h3>
              <p style="margin: 0; color: #475569; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>
            </div>
            ` : ''}

            <!-- Action Button -->
            <div style="text-align: center; margin-top: 30px;">
              <a href="mailto:${safeEmail}?subject=Re: Votre réservation Sab-Fit - Réf ${reservationId.slice(0, 8)}" 
                 style="display: inline-block; background: #3B82F6; color: white; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 16px;">
                📧 Contacter le client
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px;">
              Sab-Fit Dashboard | Réf: ${reservationId}<br>
              <a href="https://www.sab-fit.com/admin" style="color: #3b82f6; text-decoration: none;">Gérer les réservations</a>
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const result = await sendEmail({
      from: FROM_EMAIL,
      to: SABRINA_EMAIL,
      subject: `💳 Réservation Stripe - ${safeName} - ${safeTotal}€ (en attente)`,
      html,
    });
    console.log("✅ Email Sabrina [STRIPE PENDING] envoyé:", result);
    return result;
  } catch (error) {
    console.error("❌ Erreur email Sabrina [STRIPE PENDING]:", error);
    throw error;
  }
}

// ============================================
// FLUX 4: ÉCHECS & REMBOURSEMENTS (Phase 3)
// ============================================

/**
 * Email au CLIENT — Réservation annulée par la praticienne.
 */
export async function sendCancellationToCustomer({
  customerName,
  customerEmail,
  reservationId,
  refunded,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
  refunded?: boolean;
}) {
  console.log("📧 [ANNULATION] Email annulation client:", customerEmail);

  const safeName = escapeHtml(customerName);

  const html = `
    <!DOCTYPE html>
    <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #64748b 0%, #475569 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">Réservation annulée</h1>
            <p style="margin: 10px 0 0 0; color: #e2e8f0; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>
          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre réservation a été annulée. ${refunded ? 'Le remboursement a été effectué et sera visible sur votre compte sous quelques jours ouvrés.' : 'Nous sommes désolés pour ce contretemps.'}
            </p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Vous pouvez réserver un nouveau créneau à tout moment sur le site.
            </p>
            <div style="text-align: center; margin: 25px 0;">
              <a href="https://www.sab-fit.com/#contact" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: bold;">
                Choisir un autre créneau
              </a>
            </div>
            <p style="color: #64748b; font-size: 14px;">
              Une question ? Contactez Sabrina au <strong>06 66 26 24 29</strong>.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    return await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `Réservation annulée - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
    });
  } catch (error) {
    console.error("❌ Erreur email annulation:", error);
    throw error;
  }
}

/**
 * Email au CLIENT — Échec de paiement en ligne.
 * Informe que le créneau est libéré et propose de réessayer.
 */
export async function sendPaymentFailedToCustomer({
  customerName,
  customerEmail,
  reservationId,
  slot,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
  slot?: EmailSlot | null;
}) {
  console.log("📧 [ÉCHEC] Email échec paiement client:", customerEmail);

  const safeName = escapeHtml(customerName);
  const slotInfo = formatSlotInfo(slot);

  const html = `
    <!DOCTYPE html>
    <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">Paiement non abouti</h1>
            <p style="margin: 10px 0 0 0; color: #fee2e2; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>
          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre paiement n'a pas pu être finalisé${slotInfo ? ` pour le créneau du <strong>${slotInfo}</strong>` : ''}.
              Le créneau a été libéré et reste disponible si vous souhaitez réessayer.
            </p>
            <div style="text-align: center; margin: 25px 0;">
              <a href="https://www.sab-fit.com/#contact" style="display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: bold;">
                Réessayer la réservation
              </a>
            </div>
            <p style="color: #64748b; font-size: 14px;">
              Une question ? Contactez Sabrina au <strong>06 66 26 24 29</strong>.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    return await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `Paiement non abouti - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
    });
  } catch (error) {
    console.error("❌ Erreur email échec paiement:", error);
    throw error;
  }
}

/**
 * Email au CLIENT — Remboursement effectué, réservation annulée.
 */
export async function sendRefundNotificationToCustomer({
  customerName,
  customerEmail,
  reservationId,
}: {
  customerName: string;
  customerEmail: string;
  reservationId: string;
}) {
  console.log("📧 [REMBOURSEMENT] Email remboursement client:", customerEmail);

  const safeName = escapeHtml(customerName);

  const html = `
    <!DOCTYPE html>
    <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f1f5f9;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #64748b 0%, #475569 100%); padding: 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px; font-weight: bold;">Remboursement effectué</h1>
            <p style="margin: 10px 0 0 0; color: #e2e8f0; font-size: 14px;">Référence: ${reservationId.slice(0, 8).toUpperCase()}</p>
          </div>
          <div style="padding: 30px;">
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Bonjour <strong>${safeName}</strong>,
            </p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">
              Votre remboursement a bien été effectué. Votre réservation a été annulée et le créneau libéré.
              Le montant sera recrédité sur votre moyen de paiement sous quelques jours ouvrés selon votre banque.
            </p>
            <p style="color: #64748b; font-size: 14px;">
              Une question ? Contactez Sabrina au <strong>06 66 26 24 29</strong>.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    return await sendEmail({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `Remboursement effectué - Réf: ${reservationId.slice(0, 8).toUpperCase()}`,
      html,
    });
  } catch (error) {
    console.error("❌ Erreur email remboursement:", error);
    throw error;
  }
}

// ============================================
// FONCTIONS LEGACY (pour compatibilité)
// ============================================

/**
 * @deprecated Utiliser sendNotificationToSabrinaSurPlace ou sendNotificationToSabrinaPaye
 */
export async function sendReservationToSabrina({
  customerName,
  customerEmail,
  customerPhone,
  message,
  cartItems,
  total,
}: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  message: string;
  cartItems?: Array<{ title: string; price: string; quantity: number }>;
  total?: string;
}) {
  // Redirection vers la nouvelle fonction pour paiement sur place
  return sendNotificationToSabrinaSurPlace({
    reservationId: 'legacy-' + Date.now(),
    customerName,
    customerEmail,
    customerPhone,
    services: cartItems || [],
    total: total || '0',
    message,
  });
}

/**
 * @deprecated Utiliser sendConfirmationToCustomerSurPlace ou sendConfirmationToCustomerPaye
 */
export async function sendConfirmationToCustomer({
  customerName,
  customerEmail,
  message,
  cartItems,
  total,
}: {
  customerName: string;
  customerEmail: string;
  message: string;
  cartItems?: Array<{ title: string; price: string; quantity: number }>;
  total?: string;
}) {
  // Redirection vers la nouvelle fonction pour paiement sur place
  return sendConfirmationToCustomerSurPlace({
    customerName,
    customerEmail,
    reservationId: 'legacy-' + Date.now(),
    services: cartItems || [],
    total: total || '0',
  });
}
