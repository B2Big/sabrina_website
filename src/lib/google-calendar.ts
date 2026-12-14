/**
 * Intégration Google Calendar (OAuth2 mono-compte — l'agenda de Sabrina).
 *
 * - Connexion OAuth2 (authorization code) avec refresh token chiffré en base.
 * - Sync descendante : les événements "occupés" de l'agenda deviennent des
 *   indisponibilités (source = "google") qui masquent les créneaux du site.
 * - Sync montante : chaque réservation confirmée crée un événement dans l'agenda.
 *
 * L'intégration est INACTIVE tant que GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET /
 * CALENDAR_ENCRYPTION_KEY ne sont pas configurés.
 */

import { prisma } from '@/lib/db-services';
import crypto from 'node:crypto';
import { tzOffsetMinutes } from '@/lib/slots';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.email',
];

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.CALENDAR_ENCRYPTION_KEY
  );
}

function getRedirectUri(): string {
  const base = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';
  return `${base}/api/admin/google-calendar/callback`;
}

// ============================================
// CHIFFREMENT DES TOKENS (AES-256-GCM)
// ============================================

function getEncryptionKey(): Buffer {
  const key = process.env.CALENDAR_ENCRYPTION_KEY;
  if (!key) throw new Error('CALENDAR_ENCRYPTION_KEY non configurée');
  return crypto.createHash('sha256').update(key).digest();
}

export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptToken(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split('.');
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Token chiffré invalide');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivB64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

// ============================================
// FLUX OAuth2
// ============================================

export function getGoogleAuthUrl(): string {
  if (!isGoogleCalendarConfigured()) return '';
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: getRedirectUri(),
    response_type: 'code',
    access_type: 'offline', // → refresh token
    prompt: 'consent',
    scope: SCOPES.join(' '),
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function handleGoogleAuthCallback(code: string): Promise<{ email: string }> {
  if (!isGoogleCalendarConfigured()) throw new Error('Google Calendar non configuré');

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: getRedirectUri(),
      grant_type: 'authorization_code',
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Échec échange du code OAuth : ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  const accessToken: string = data.access_token;
  const refreshToken: string | undefined = data.refresh_token;
  const expiresIn: number = data.expires_in ?? 3600;

  if (!refreshToken) {
    throw new Error('Refresh token manquant (réessayez avec un compte non déjà autorisé)');
  }

  // Récupérer l'email du compte connecté (scope userinfo.email),
  // sinon via l'identifiant du calendrier principal (= email du compte).
  let email = 'agenda-sabrina';
  try {
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (profileRes.ok) {
      const profile = await profileRes.json();
      if (profile.email) email = profile.email;
    }
  } catch {
    // on tentera le fallback ci-dessous
  }
  if (email === 'agenda-sabrina') {
    try {
      const calRes = await fetch(`${GOOGLE_CALENDAR_API}/calendars/primary`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (calRes.ok) {
        const cal = await calRes.json();
        if (cal.id) email = cal.id;
      }
    } catch {
      // garde le fallback
    }
  }

  // Upsert du token chiffré
  const expiresAt = new Date(Date.now() + expiresIn * 1000);
  await prisma.googleCalendarToken.upsert({
    where: { email },
    update: {
      accessToken: encryptToken(accessToken),
      refreshToken: encryptToken(refreshToken),
      expiresAt,
    },
    create: {
      email,
      accessToken: encryptToken(accessToken),
      refreshToken: encryptToken(refreshToken),
      expiresAt,
    },
  });

  return { email };
}

export async function disconnectGoogleCalendar(): Promise<void> {
  await prisma.googleCalendarToken.deleteMany({});
}

export async function getConnectedCalendarEmail(): Promise<string | null> {
  const token = await prisma.googleCalendarToken.findFirst({ select: { email: true } });
  return token?.email ?? null;
}

/** Retourne un access token valide (rafraîchi si expiré), ou null si non connecté. */
async function getValidAccessToken(): Promise<string | null> {
  if (!isGoogleCalendarConfigured()) return null;

  const stored = await prisma.googleCalendarToken.findFirst();
  if (!stored) return null;

  if (stored.expiresAt.getTime() > Date.now() + 60 * 1000) {
    return decryptToken(stored.accessToken);
  }

  // Rafraîchir
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: decryptToken(stored.refreshToken),
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    console.error('[GOOGLE] Refresh token rejeté — reconnexion nécessaire');
    return null;
  }

  const data = await res.json();
  await prisma.googleCalendarToken.update({
    where: { id: stored.id },
    data: {
      accessToken: encryptToken(data.access_token),
      expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000),
    },
  });

  return data.access_token;
}

// ============================================
// SYNC DESCENDANTE : indispos Google → blocages
// ============================================

/** "YYYY-MM-DD" (date locale Paris) → instant UTC de 00:00 à Paris. */
function parisDateToUtc(dateStr: string): Date {
  const naive = new Date(`${dateStr}T00:00:00Z`);
  const offset = tzOffsetMinutes(naive, 'Europe/Paris');
  return new Date(naive.getTime() - offset * 60000);
}

type GoogleEvent = {
  id: string;
  status?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  summary?: string;
  extendedProperties?: { private?: Record<string, string> };
};

/**
 * Récupère les événements "occupés" de l'agenda sur une fenêtre donnée
 * et les transforme en indisponibilités (source = "google").
 * - événements à horaire précis : plage exacte
 * - événements journée entière (congés, etc.) : journée complète (Paris)
 * - ignorent les événements transparents et ceux créés par Sab-Fit
 *   (une réservation bloquant déjà son propre créneau).
 */
export async function syncGoogleUnavailabilities(daysAhead = 30): Promise<{ imported: number }> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) return { imported: 0 };

  const timeMin = new Date();
  const timeMax = new Date(timeMin.getTime() + daysAhead * 24 * 3600 * 1000);

  const res = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events?` +
      new URLSearchParams({
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '250',
      }),
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) {
    throw new Error(`Google API error: ${res.status}`);
  }

  const data = await res.json();
  const events: GoogleEvent[] = data.items || [];

  const toCreate: Array<{ startAt: Date; endAt: Date; reason: string; source: string }> = [];
  const now = Date.now();

  for (const event of events) {
    if (event.status === 'cancelled') continue;
    if (event.transparency === 'transparent') continue; // marqué « libre »
    if (event.extendedProperties?.private?.sabfit_reservation) continue; // créé par Sab-Fit

    let startAt: Date | null = null;
    let endAt: Date | null = null;

    if (event.start?.dateTime && event.end?.dateTime) {
      startAt = new Date(event.start.dateTime);
      endAt = new Date(event.end.dateTime);
    } else if (event.start?.date && event.end?.date) {
      // Journée entière : Google renvoie une date de fin exclusive
      startAt = parisDateToUtc(event.start.date);
      endAt = parisDateToUtc(event.end.date);
    }

    if (!startAt || !endAt) continue;
    if (isNaN(startAt.getTime()) || isNaN(endAt.getTime())) continue;
    if (endAt.getTime() <= startAt.getTime()) continue;
    if (endAt.getTime() < now) continue; // déjà passé

    toCreate.push({
      startAt,
      endAt,
      reason: event.summary || 'Indisponible (agenda)',
      source: 'google',
    });
  }

  // Remplacement atomique des indispos Google (pas de fenêtre sans blocage)
  await prisma.$transaction(async (tx) => {
    await tx.unavailability.deleteMany({ where: { source: 'google' } });
    if (toCreate.length > 0) {
      await tx.unavailability.createMany({ data: toCreate });
    }
  });

  return { imported: toCreate.length };
}

// ============================================
// AUTO-SYNC PARESSEUSE (lecture des indispos avant calcul des créneaux)
// ============================================

const AUTO_SYNC_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
let lastAutoSyncAt = 0;
let autoSyncInFlight: Promise<void> | null = null;

/**
 * Synchronise les indisponibilités Google au plus une fois toutes les 10 min.
 * Appelé avant le calcul des créneaux (libération/import paresseux, sans cron).
 * Ne lève jamais d'exception (une panne Google ne doit pas casser le site).
 */
export async function maybeSyncGoogleUnavailabilities(): Promise<void> {
  if (!isGoogleCalendarConfigured()) return;
  if (Date.now() - lastAutoSyncAt < AUTO_SYNC_INTERVAL_MS) return;
  if (autoSyncInFlight) return autoSyncInFlight;

  autoSyncInFlight = (async () => {
    try {
      const token = await prisma.googleCalendarToken.findFirst({ select: { id: true } });
      lastAutoSyncAt = Date.now();
      if (!token) return;
      await syncGoogleUnavailabilities(30);
    } catch (error) {
      console.error('[GOOGLE] Auto-sync des indisponibilités échouée:', error);
    } finally {
      autoSyncInFlight = null;
    }
  })();

  return autoSyncInFlight;
}

// ============================================
// SYNC MONTANTE : réservations → événements Google
// ============================================

export async function createGoogleEventForReservation(reservation: {
  id: string;
  startAt: Date | null;
  endAt: Date | null;
  serviceTitle: string;
  customerName: string;
  customerPhone: string;
  message?: string | null;
}): Promise<void> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) return;
  if (!reservation.startAt || !reservation.endAt) return;

  const notes = reservation.message?.trim();

  const res = await fetch(`${GOOGLE_CALENDAR_API}/calendars/primary/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: `${reservation.serviceTitle} — ${reservation.customerName}`,
      description: [
        'Réservation Sab-Fit',
        `Client : ${reservation.customerName}`,
        `Téléphone : ${reservation.customerPhone}`,
        notes ? `Besoins / santé / objectifs : ${notes}` : null,
        `Réf : ${reservation.id.slice(0, 8).toUpperCase()}`,
      ].filter(Boolean).join('\n'),
      start: { dateTime: reservation.startAt.toISOString(), timeZone: 'Europe/Paris' },
      end: { dateTime: reservation.endAt.toISOString(), timeZone: 'Europe/Paris' },
      // Marqueur pour ne pas réimporter nos propres RDV comme indisponibilités
      extendedProperties: {
        private: { sabfit_reservation: reservation.id },
      },
    }),
  });

  if (!res.ok) {
    console.error('[GOOGLE] Échec création événement:', res.status);
    return;
  }

  const event = await res.json();
  if (event.id) {
    await prisma.reservation.update({
      where: { id: reservation.id },
      data: { googleEventId: event.id },
    });
  }
}

export async function deleteGoogleEventForReservation(googleEventId: string | null): Promise<void> {
  if (!googleEventId) return;
  const accessToken = await getValidAccessToken();
  if (!accessToken) return;

  try {
    await fetch(`${GOOGLE_CALENDAR_API}/calendars/primary/events/${googleEventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch (error) {
    console.error('[GOOGLE] Échec suppression événement:', error);
  }
}
