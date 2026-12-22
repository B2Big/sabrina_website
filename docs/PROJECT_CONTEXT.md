# Contexte du Projet Sabrina Coaching

**Dernière mise à jour** : 2026-12-22
**Version** : Booking complet + Outil dispo Sabrina + Planning de cours collectifs
**Session** : 2026-12-21/22 (voir `docs/sessions/2026-12/SESSION_2026-12-22.md`) — dernière session 14/15/12 : `SESSION_2026-12-14.md`

---

## 1. Vue d'ensemble 360°

Plateforme web "Mobile-First" (PWA) pour Sabrina, coach sportive et masseuse.
Le projet est désormais consolidé autour d'une **application web unique** (Next.js) qui gère :
- La vitrine des services (Coaching & Massages)
- La réservation et le paiement en ligne (Stripe)
- **La réservation avec paiement sur place** (NOUVEAU)
- Un moteur de promotion psychologique ("Panic Sell")
- Une administration complète
- Les notifications email automatiques (Resend)

*Note : Le projet d'application native séparée a été abandonné pour centraliser les efforts sur cette PWA.*

---

## 2. Stack Technique

| Composant | Technologie |
|-----------|-------------|
| **Framework** | Next.js 16 (App Router) |
| **Langage** | TypeScript / React 19 |
| **Styling** | Tailwind CSS 4 + Framer Motion |
| **Backend (BaaS)** | Supabase (PostgreSQL + Auth) |
| **ORM** | Prisma v5 |
| **Paiement** | Stripe Checkout + Klarna 3x |
| **Emails** | Resend API (domaine sab-fit.com vérifié) |
| **Déploiement** | Netlify |

---

## 3. Architecture des Données (PostgreSQL)

### Modèles Principaux :

1. **services** : Prestations (20 services — Coaching, Massages, Cures)
2. **promotions** : Offres temporaires ("Panic Sell")
3. **users** : Administrateurs (Sabrina)
4. **reservations** : Réservations clients
   - `status` : `attente_paiement_sur_place` | `paye_confirme` | `annule` | `termine`
   - `paymentMethod` : `sur_place` | `stripe`
   - `stripeSessionId`, `stripePaymentId`, `paidAt`
5. **newsletter_subscribers** : Abonnés newsletter (RGPD)
6. **admin_logs** : Audit trail des actions admin
7. **health_checks** : Pings quotidiens pour garder Supabase actif

---

## 4. Fonctionnalités Clés

### A. Partie Publique (Front-Office)

#### Catalogue & Panier
- **Catalogue Dynamique** : 20 services récupérés en temps réel depuis la BDD
- **Panic Sell (Vente Flash)** : Bandeau d'alerte avec calcul auto des prix barrés
- **Panier Flottant** : Affiche le total et permet la réservation
- **Badges Marketing** : "Top Choix", "Best Value", économies en euros
- **Photo Marquee** : Double rangée d'images sport/massage animées
- **Carrousel Hero** : 5 images optimisées WebP avec autoplay et navigation
- **Style Excalidraw** : Cartes, boutons et sections avec rendu dessin moderne pastel

#### SEO & GEO (moteurs de réponse IA)
- **`llms.txt`** + **`llms-full.txt`** : standard pour ChatGPT, Claude, Gemini, Perplexity
- **robots.txt** : 20+ bots IA autorisés (GPTBot, ClaudeBot, Google-Extended, MistralBot, CCBot...)
- **Pages dédiées par service** : `/services/[slug]` avec JSON-LD Service + Offer + FAQ
- **Pages locales** : `/villes/toulon`, `/villes/hyeres`, `/villes/la-seyne-sur-mer`, `/villes/la-valette-du-var`
- **Blog** : 4 articles de fond avec images, JSON-LD BlogPosting
- **Pages statiques SEO** : `/tarifs` (prix dynamiques), `/faq`, `/a-propos` (E-E-A-T)
- **JSON-LD dynamique** : catalogue généré depuis la DB, FAQ alignée sur le contenu visible
- **Sitemap** : 25+ vraies URL (services, villes, blog)

#### Réservation (DUAL FLOW)

| Flux | Paiement | Emails | Statut |
|------|----------|--------|--------|
| **Sur Place** | Lors du RDV, en main propre | 🟠 Orange (confirmation) | `attente_paiement_sur_place` |
| **En Ligne** | Stripe (CB / PayPal / Klarna 3x) | 🟢 Vert (reçu inclus) | `paye_confirme` |

**Formulaire optimisé** :
- Toggle "Réserver uniquement" / "Réserver et payer"
- Champ "date souhaitée"
- Pas de champ message libre — orienté vente directe
- Pleine largeur sur mobile

#### Booking par créneaux + Outil dispo Sabrina (DÉPLOYÉ en prod)

**Côté cliente :**
- Planning **multi-jours** affichant **uniquement les créneaux proposés par Sabrina** (plus de fallback hebdo)
- Chaque créneau : heure + type (bleu coaching / rose massage) + nombre de places restantes
- Créneau **obligatoire** avant réservation (front + serveur)
- Soft-lock 15 min anti double-booking, décrément des places en direct à la sélection

**Côté Sabrina (page magique `/dispo`) :**
- Accès par lien secret (aucun login), raccourci iPhone
- Grille semaine (7 jours × heures 8h-19h) : tap = proposer/retirer, boutons groupés (Matin/AM/Journée/Vider/Fermer)
- Sélecteur de type (Coaching/Massage/Les deux) + nombre de places (1 = individuel, N = collectif)
- Fiche cliente au tap sur une réservation : nom, date, statut de paiement, prestation, téléphone, infos santé, boutons Appeler / Annuler / Rembourser

**Backend :**
- Modèles : `AvailabilitySlot` (category + capacity), `AvailabilityRule` (horaires hebdo), `Unavailability` (blocages), `SlotLock` (verrou 15 min)
- API : `/api/slots`, `/api/slots/upcoming`, `/api/slots/lock`
- Webhook Stripe durci : idempotence atomique, vérification montant, `charge.refunded`, `checkout.session.expired`
- Remboursement Stripe + annulation + email client (Resend) + événement Google
- Emails : date/heure du créneau + pièce jointe **.ics**
- Google Calendar OAuth2 (optionnel, tokens chiffrés) — guide : `docs/GOOGLE_CALENDAR_SETUP.md`

**Emails automatiques** (via Resend) :
- Client : Confirmation, échec, remboursement, annulation
- Sabrina : Notification nouvelle réservation

### B. Administration (Back-Office)

Accessible via `/admin`
- **Dashboard Services** : CRUD complet + **réorganisation par glisser-déposer**
- **Gestion Panic Sell** : Interface simplifiée One-Click
- **Newsletter** : Statistiques, export CSV, copie emails
- **Audit Trail** : **Historique complet des actions admin (NOUVEAU)**
- **Rôles** : ADMIN (Sabrina) / DEVELOPER (Johan)
- **Sécurité** : **Session 1h avec timeout, Remember Me (NOUVEAU)**

---

## 5. État Actuel (09/07/2026)

### ✅ Opérationnel
- [x] Base de données connectée (Supabase)
- [x] Catalogue services dynamique avec **ordre personnalisable**
- [x] **Réservation "sur place" + emails** (2 templates)
- [x] **Paiement Stripe + webhooks** (2 templates)
- [x] **Emails Resend configurés** (domaine vérifié)
- [x] Dashboard admin sécurisé avec **Audit Trail complet**
- [x] **Session admin 1h avec timeout** et remember me
- [x] Système newsletter RGPD
- [x] Page CGU/RGPD
- [x] PWA installable
- [x] **SEO optimisé** (JSON-LD, WebP, meta tags)
- [x] **Images optimisées WebP** (-60% poids)
- [x] **Refonte visuelle Excalidraw** — style dessin moderne, palette pastel
- [x] **Formulaire de réservation/vente** — toggle sur place / en ligne
- [x] **Instagram intégré** dans navbar et section Sabrina
- [x] **Prix promo cohérents** — la remise est appliquée à l'affichage ET au paiement Stripe (via `src/lib/pricing.ts`)
- [x] **Credentials admin tournés** — mots de passe via variables d'env, plus aucun secret en dur
- [x] **Logs d'audit protégés** — `'use server'` retiré de `lib/audit.ts`, `requireAdmin` sur les lectures admin
- [x] **Écosystème GEO complet** — `llms.txt` + `llms-full.txt`, pages services/villes/blog/tarifs/faq/a-propos, JSON-LD cohérent
- [x] **Performance optimisée** — animations CSS pures (canvas et framer-motion décoratifs remplacés), panier mémoïsé, fontes nettoyées, image OG compressée (-95 %)

### ⚠️ Configuration Production
- [x] URL webhook Stripe configurée (`www.sab-fit.com`)
- [x] Variables d'environnement Netlify OK
- [x] Paiement Stripe testé en production
- [x] Klarna 3x configuré et fonctionnel
- [x] Seed Prisma sécurisé (upsert, pas de suppression)
- [x] **Workflow GitHub Actions** — Ping Supabase auto **quotidien** avec écriture en DB (via anon key + RLS) + alerte email Resend si échec — **validé en production**
- [ ] Analytics (Google Analytics / Plausible) - optionnel
- [ ] Monitoring erreurs (Sentry) - optionnel

---

## 6. Flux de Réservation (Détail)

### A. Paiement sur Place
```
Formulaire → Validation Zod → Création DB (attente_paiement_sur_place)
→ Email client (🟠) → Email Sabrina (🟠)
```

### B. Paiement en Ligne (Stripe)
```
Formulaire → Création DB → Session Stripe → Redirection paiement
→ Webhook checkout.session.completed → Mise à jour DB (paye_confirme)
→ Email client (🟢 avec reçu) → Email Sabrina (🟢)
```

---

## 7. Fichiers Clés

| Fichier | Rôle |
|---------|------|
| `src/app/actions.ts` | Server action réservation sur place |
| `src/lib/pricing.ts` | **Logique de prix partagée affichage/checkout (NOUVEAU)** |
| `src/lib/slug.ts` | **Slugification SEO des services (NOUVEAU)** |
| `src/lib/slots.ts` | **Moteur de calcul des créneaux libres — booking (NOUVEAU)** |
| `src/lib/booking.ts` | **Soft-lock et vérification de disponibilité — booking (NOUVEAU)** |
| `src/lib/ics.ts` | **Génération .ics pour les emails — booking (NOUVEAU)** |
| `src/lib/google-calendar.ts` | **OAuth2 Google Calendar + sync — booking (NOUVEAU)** |
| `src/components/slot-picker.tsx` | **Sélecteur de créneau du formulaire — booking (NOUVEAU)** |
| `src/components/admin/booking-manager.tsx` | **Admin mobile réservations — booking (NOUVEAU)** |
| `src/app/api/slots/` | **API créneaux disponibles + verrou — booking (NOUVEAU)** |
| `src/app/api/slots/upcoming/` | **Planning multi-jours client (créneaux proposés) — dispo (NOUVEAU)** |
| `src/app/dispo/page.tsx` | **Page magique /dispo (accès jeton, sans login) — dispo (NOUVEAU)** |
| `src/app/dispo/dispo-actions.ts` | **Actions dispo (grille, annulation, remboursement) — dispo (NOUVEAU)** |
| `src/components/dispo/dispo-manager.tsx` | **Grille Doodle + fiche cliente — dispo (NOUVEAU)** |
| `src/components/app-shell.tsx` | **Masque la nav du site sur /dispo — dispo (NOUVEAU)** |
| `src/app/api/admin/google-calendar/` | **Routes OAuth Google — booking (NOUVEAU)** |
| `docs/GOOGLE_CALENDAR_SETUP.md` | **Guide pas-à-pas activation Google Cloud OAuth (NOUVEAU)** |
| `src/data/faqs.ts` | **FAQ source unique (NOUVEAU)** |
| `src/data/cities.ts` | **Pages locales par ville (NOUVEAU)** |
| `src/data/blog-posts.ts` | **Articles de blog (NOUVEAU)** |
| `src/app/services/[slug]/page.tsx` | **Pages dédiées par service (NOUVEAU)** |
| `src/app/villes/[slug]/page.tsx` | **Pages locales (NOUVEAU)** |
| `public/llms.txt` | **Fichier GEO pour agents IA (NOUVEAU)** |
| `public/llms-full.txt` | **Contenu complet pour IA (NOUVEAU)** |
| `src/lib/resend.ts` | Templates emails (4 variants) |
| `src/lib/audit.ts` | Système d'audit trail |
| `src/app/api/webhooks/stripe/route.ts` | Handler webhook Stripe |
| `src/app/api/admin/audit-logs/route.ts` | API audit logs |
| `src/components/contact-form.tsx` | Formulaire réservation/vente avec toggle |
| `src/components/navbar.tsx` | Navigation avec badge Instagram |
| `src/components/about-section.tsx` | Présentation Sabrina + lien Instagram |
| `src/components/admin/audit-log.tsx` | Panel audit admin |
| `src/app/admin/layout.tsx` | Layout avec timeout 1h |
| `src/lib/constants.ts` | Constantes centralisées |
| `prisma/schema.prisma` | Modèles Reservation, AdminLog, Service |
| `src/components/hero.tsx` | **Carrousel hero 5 images (NOUVEAU)** |
| `src/components/service-card.tsx` | **Cards marketing + scarcity (NOUVEAU)** |
| `src/components/scarcity-badge.tsx` | **Badge urgence disponibilité (NOUVEAU)** |
| `src/components/photo-marquee.tsx` | **Marquee images sport/massage (NOUVEAU)** |

---

## 8. Configuration Email (Resend)

- **Domaine** : `sab-fit.com` ✅ Vérifié (DKIM + SPF)
- **From** : `contact@sab-fit.com`
- **To Client** : Email fourni dans le formulaire
- **To Admin** : `sabcompan8306@gmail.com`

**Templates** :
- `sendConfirmationToCustomerSurPlace()` - 🟠 Client (sur place)
- `sendNotificationToSabrinaSurPlace()` - 🟠 Admin (sur place)
- `sendConfirmationToCustomerPaye()` - 🟢 Client (payé)
- `sendNotificationToSabrinaPaye()` - 🟢 Admin (payé)

---

## 9. Roadmap

### Audit 2026-09-05 — Corrections restantes (par priorité)
- [x] Prix promo cohérents affichage/checkout
- [x] Rotation credentials admin
- [x] Protection des logs d'audit
- [x] Classes Tailwind fantômes + media query mobile
- [x] **Chantier SEO/GEO** — llms.txt, pages services/villes/blog/tarifs/faq/a-propos
- [x] **Performance** — animations CSS, panier mémoïsé, fontes nettoyées, image OG compressée
- [x] **Booking par créneaux** — DÉPLOYÉ (5 phases) + outil dispo Sabrina (page magique, type, capacité, annulation/remboursement)
- [x] **Restaurer le lint** — eslint rétrogradé en ^9 (0 erreur, warnings documentés)
- [ ] **Supprimer les paquets inutilisés** — next-auth (CVE critical), bcryptjs, react-hook-form, @stripe/stripe-js, ts-node
- [ ] **CI GitHub** — build+lint (le lint tourne maintenant)
- [ ] **`npm audit fix`** — next → 16.3.4 (CVE high), resend → 6.26
- [ ] **Nettoyer le code mort** — Testimonials/Faq/ValuesSection, ClientOnly, optimized-image, modèle Order
- [ ] **Factoriser** — resend.ts (~1300 lignes), logique newsletter ×3, checkout dupliqué ×2
- [ ] **Accessibilité** — contrastes WCAG, aria-expanded
- [ ] **Durcir le webhook Stripe** — vérif amount_total (fait), idempotence atomique (fait)
- [ ] **Rate limiting Redis** — remplacer l'in-memory
- [ ] **Tests** — ciblés checkout/emails, suppression des console.log sensibles
- [ ] **Avis Google** — activer `googleReviewsUrl` (action manuelle Sabrina)

### Court Terme
- [x] **Refonte marketing des offres** — 20 services avec badges économies
- [x] **Carrousel hero** — 5 images WebP avec autoplay
- [x] **Klarna 3x** — Paiement fractionné sans frais
- [ ] **Dashboard réservations** - Vue liste des réservations clients dans /admin
- [ ] **Export CSV** - Export des données audit et réservations
- [ ] **Filtres audit avancés** - Par date, par action, par admin
- [ ] **Statistiques de vente** - Graphiques et métriques

### Moyen Terme
- [ ] **Calendrier réservations** - Vue calendrier des RDV
- [ ] **Notifications email** - Alertes nouvelles réservations
- [ ] **Programme de fidélité** - Points et récompenses
- [ ] **Espace client** - Historique achats clients

### Long Terme
- [ ] **Rappels automatiques** - SMS/email avant RDV
- [ ] **Intégration calendrier** - Google/Outlook
- [ ] **Application mobile native** - Si besoin identifié

---

## 10. Sécurité & Audit

### Audit Trail (Nouveau)
**12 types d'actions trackées automatiquement**:
- Connexions/déconnexions (LOGIN, LOGOUT)
- CRUD services (CREATE, UPDATE, DELETE)
- Gestion promotions
- Réorganisation services
- Actions système (EXPORT, CLEANUP)

**Données stockées**:
- User ID, email, IP address
- Action, entité concernée, détails JSON
- Timestamp précis

### Session Admin
- Timeout après 1h d'inactivité
- Avertissement 2min avant déconnexion
- Remember Me optionnel (30 jours)
- Double vérification (middleware + page)

---

## 11. Mises à jour récentes (13–14/12) — DÉPLOYÉES en prod (`main` @ `54ee4a9`)

- **Planning de cours collectifs coachés** : `AvailabilitySlot` enrichi de `label`, `coach`, `serviceId`, `kind`
  (« availability » = créneau horaire / « class » = cours). Ajout de cours avec **horaires libres**,
  coach, places, couleur, **répétition hebdo**, **prestation liée optionnelle** (visible alors seulement
  pour ce service). `dispoAddClass`.
- **Onglets** : `/dispo` → Calendrier / Planning des cours ; formulaire cliente → Créneaux / Planning
  (sélecteur **toujours visible**, mode consultation avant choix de presta).
- **Fermeture globale** : table `settings` + `lib/settings.ts` + interrupteur « Tout fermer / Réactiver »
  (masque tout, checkout 403, résa sur place refusée) + **« Tout vider »** (purge créneaux + cours futurs).
- **Fiabilisation réservation** : libération des verrous (`DELETE /api/slots/lock`), **créneau obligatoire
  serveur** (onsite + checkout), panier sans cumul quantité (1 presta = 1 séance), fetch différé du
  sélecteur, **message « fermé »** correct, **annulation d'une résa payée interdite sans remboursement**.
- **Token magique** : rotation effectuée, nouveau token actif en prod, ancien mort (404).
- **Non couvert / à faire** : paiement Stripe réel E2E (webhook + emails) à tester manuellement ;
  pas de monitoring ni de tests automatisés ; bouton « payé sur place » manquant.

---

## 12. Mises à jour récentes (2026-12-14 soir) — Chantier réservation Phases 1–5 (prod)

- **Catalogue** : `Service` + `subcategory`, `sessionsIncluded`, `bookingMode` ; `durationMinutes` éditable admin ; backfill des 23 prestations.
- **Vitrine** : onglets de filtrage par format (compteurs, sticky) sur Coaching & Soins ; formulaire avec champ besoins/santé ; panier mixte signalé.
- **Booking** : slots filtrés par `durationMinutes` ; `bookingMode` (`slot_onsite` bloqué en ligne, `none` sans créneau).
- **Paiements** : webhooks durcis (montant/devise, métadonnée PI, libération immédiate) ; emails avec plage horaire + rappel besoins ; `.ics` joint + lien « Ajouter à mon agenda » (`/api/reservations/[id]/ics`).
- **Admin mobile** : agenda du jour lisible, notes santé visibles, boutons Appeler/Annuler larges.
- **Google Calendar** : sync bidirectionnelle complète (notes, journées entières, transaction atomique, auto-sync 10 min, scope email) — OAuth testé en local, variables restant à ajouter sur Netlify.
- **Retrait du planning de cours** : `/dispo` et API ne gèrent plus que les créneaux (`kind='class'` masqué).
- **Règle Git** : commit local possible, **push/déploiement uniquement sur demande explicite** (voir `AGENTS.md`).

---

**Projet déployé et stabilisé.** Livrable pour l'usage (coach solo, faible volume), avec les
vérifications manuelles listées ci-dessus avant remise (paiement réel, emails, `/dispo` mobile).

---

## 13. Mises à jour récentes (2026-12-21/22) — DÉPLOYÉES en prod (`main` @ `17f13f8`)

- **Cartes & réservation** : `Service.image` + upload photo Supabase Storage dans l'admin (compression client, limite Server Actions 8 Mo) ; cartes photo 16/10 + `Découvrir` (fiche modale) + panier, sans bordures/cadres ; modale « Compléter votre expérience » ; panier flottant ouvrable ; calendrier de créneaux Matin/AM/Soir ; récapitulatif + compte à rebours du verrou 15 min ; état « aucun créneau » avec contacts ; accueil ISR 60 s.
- **Blog SEO** : 14 articles (doublon retiré), articles liés aux prestations avec liens `/services/...`, couvertures générées cohérentes (`/public/img/blog/`), sitemap auto.
- **Navigation** : barre mobile et navbar PC unifiées (burger « Plus » Blog+Instagram flouté, Réserver, thème), ancres fiables multi-pages (SPA + scroll Lenis partagé + prefetch + `scroll-padding-top`), navbar compacte, logo/CTA verre translucide.
- **Mode nuit** : bouton Lune/Soleil (navbar, barre mobile, admin, `/dispo`), préférence système + mémorisation, couverture site public + dashboard admin + login + dispo, témoignages corrigés.
- **Textes** : harmonisations (chiffres, horaires, vouvoiement, femmes-uniquement, FAQ, tarifs, footer) ; visuels 3D par section (éclair, bulles bleues, fleur, diamant).
- **Prod validée** : paiement Stripe réel 1 € + webhook + emails + `.ics` + Google Calendar, puis remboursement (statut `annule`, créneau libéré, événement supprimé). Google Calendar connecté en prod.
- **Livrable** : `docs/delivery_package/GUIDE_SABRINA_NOUVEAUTES.pdf`.
- **Reste** : décisions produit (35 €/50 € Séance Individuelle, Duo/Trio, Avis Vérifiés, BPJEPS), monitoring + tests auto, supprimer `.rotated-passwords.txt` après sauvegarde, base prod partagée avec le local.
