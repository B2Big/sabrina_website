# 📜 Changelog - Sab-Fit PWA

> Historique complet de tous les développements et déploiements de l'application Sab-Fit

---

## [2026-12-21/22] — Cartes illustrées & Découvrir, upload photo, blog SEO, navigation, mode nuit (prod)

### 🃏 Cartes prestations & parcours
- Champ `Service.image` + migration additive ; upload photo dans l'admin via Supabase Storage (bucket `services`, compression client 1600 px, limite Server Actions 8 Mo) ; photo du Soin des pieds mise à jour.
- Cartes avec photo 16/10, badges, accroche courte, `Découvrir` (modale fiche complète) + `Ajouter au panier`, sans bordure/ombre/cadre coloré (badges seuls), coins arrondis nets.
- Modale « Compléter votre expérience ? » (suggestions cliquables + détail), panier flottant ouvrable, `Finaliser la réservation` scroll corrigé.
- Sélecteur de créneaux : calendrier mensuel + créneaux Matin/Après-midi/Soir ; récapitulatif RDV + compte à rebours 15 min ; état « aucun créneau » avec contacts.
- Filtres : « Tout voir » en dernier, grille centrée si 1-2 résultats, remontée après filtre. Accueil ISR 60 s.

### 📝 Blog & SEO
- 14 articles uniques (doublon madérothérapie retiré), 10 nouveaux liés aux prestations avec bloc « Prestations associées » vers `/services/...`.
- Couvertures générées cohérentes (bleu Coaching / rose Massage) dans `/public/img/blog/` ; JSON-LD compatible images absolues.

### 🧭 Navigation & thème
- Barre mobile et navbar PC unifiées : menu burger « Plus » (Blog + Instagram) flouté opaque, fermeture au clic sur un autre élément ; ancres fiables depuis toutes les pages (SPA + `sessionStorage`, scroll Lenis partagé, `scroll-padding-top`, prefetch) ; Créneaux retiré, Accueil retiré du PC (logo = accueil), navbar compacte.
- Logo et bouton Réserver en verre translucide + `mix-blend`.
- **Mode nuit** : bouton Lune/Soleil encadré (bars, admin, `/dispo`), mémorisé, `prefers-color-scheme`, script anti-flash, overrides CSS globaux (site + admin + login + dispo), témoignages corrigés.

### 🧹 Textes & tests prod
- Cohérence des textes (chiffres, horaires, tutoiement, « soins réservés aux femmes », FAQ, tarifs, footer), visuels 3D par section (éclair Coaching, bulles bleues « Pourquoi choisir », fleur Self Care, diamant noir FAQ).
- Test réel paiement 1 € + remboursement en prod validé (webhooks, emails, Google Calendar, libération du créneau) ; Google Calendar connecté en prod.
- Guide PDF Sabrina : `docs/delivery_package/GUIDE_SABRINA_NOUVEAUTES.pdf`.

---

## [2026-12-15] — Visuels 3D par section & Chantier 1 (nettoyage catalogue)

### 🎨 Visuels 3D uniques par section (`ui/abstract-shape.tsx`)
- Coaching : cube 3D bleu + satellites ; Sur-mesure (Pourquoi choisir) : hexagones empilés gris/blanc ;
  Self Care : fleur géométrique 3D rose ; FAQ : diamant 3D noir/anthracite.
- Animation au scroll (rotateX/rotateY + translateZ via `--p`, rAF, transforms GPU, pas de blur animé),
  fonctionne même avec « réduire les animations » activé.

### 🧹 Chantier 1 — catalogue (23 prestations, données prod)
- Reclassement des formules mensuelles « Pack Essentiel / Performance / Premium » dans l'onglet **Packs** (séances incluses 3/5/10).
- Corrections textes : Small Group Bootcamp, Soin des pieds Signature, Massage Signature Equilibre / Performance / + (objectifs, méthodes, « bien-être », « apaiser »), note Séance Individuelle.
- Durées normalisées (`1h`, `1h30`, `45 min`) + suppressions des espaces parasites.
- Ajout des caractéristiques manquantes des deux « Signature + ».

---

## [2026-12-14 · soir] — Chantier réservation (Phases 1–5), retrait du planning & finitions UI (prod)

### ✨ Catalogue & admin (Phase 1)
- `Service` enrichi (additif) : `subcategory` (Unité/Pack/Programme/Cure/Collectif), `sessionsIncluded`, `bookingMode` (`slot` | `slot_onsite` | `none`), `durationMinutes` déjà présent.
- Admin prestation : durée d'une séance, format, séances incluses, mode de réservation, durée affichée auto (`1h`, `5 x 1h`). Zod + `upsertService` + dashboard mis à jour.
- Backfill durées/séances et sous-catégories sur les 23 prestations existantes.

### 🧭 Vitrine & créneaux (Phase 2)
- Onglets de filtrage par format sur les sections Coaching & Soins (compteurs, **sticky** pendant le scroll de la section). Corrigé : `overflow-x: hidden` (html/body + page) remplacé par `overflow-clip` pour permettre `position: sticky`.
- `/api/slots/upcoming` tient compte de `durationMinutes` (privilégie les créneaux assez longs).
- `bookingMode` géré de bout en bout : `slot_onsite` = paiement sur place uniquement (bloqué côté serveur), `none` = sans créneau.
- Champ « Besoins spécifiques / santé / objectifs (optionnel) » dans le formulaire ; message panier mixte Coaching + Massage.

### 💳 Paiements, emails & .ics (Phase 3)
- Webhooks Stripe : vérification devise + montant (`amount_total`, sous-paiement refusé), `payment_intent_data.metadata.reservation_id` pour retrouver la résa sur `payment_intent.payment_failed`, libération immédiate (statut `annule`), suppression événement Google sur échec/expiration/remboursement/annulation admin.
- 6 templates Resend : plage horaire complète (« de 10h00 à 11h00 ») + rappel « besoins / objectifs » sur les emails client.
- Nouvelle route publique `/api/reservations/[id]/ics` + bouton « Ajouter à mon agenda » dans les emails client (en plus de la pièce jointe `.ics`).

### 📱 Admin mobile-first (Phase 4)
- Planning du jour : date avec année, compteur de RDV par jour, cartes chronologiques (plage horaire, statut, presta, paiement), notes santé affichées directement, boutons Appeler / Annuler ≥ 48px.

### 🗓️ Google Calendar (Phase 5)
- Écriture : événements avec nom, presta, téléphone et **notes santé** ; ajout aussi pour les réservations sur place ; suppression à l'annulation admin ; marqueur anti-boucle.
- Lecture : événements journée entière importés, événements « libre »/Sab-Fit ignorés, remplacement atomique des indispos, **auto-sync paresseuse** (max 1×/10 min, sans casser les créneaux si panne), scope `userinfo.email`.
- OAuth configuré et testé en local (agenda connecté, API Calendar 200).

### 🧹 Retrait du planning de cours
- `planning de cours` entièrement retiré de `/dispo` (onglets, formulaire cours, liste) ; les anciens `kind='class'` sont masqués côté client et admin. Seuls les **créneaux** restent.

### 🎨 Finitions
- Badge jaune des offres agrandi (mobile 11px / desktop 14px).
- Carrousel « L'expertise en Action » allégé sur mobile (swipe natif, plus d'animation ni de `will-change`), desktop conservé.
- Fallback liquid glass sur navigateurs sans réfraction SVG (iOS/Safari/Firefox/Android).
- Modèle de `Service` documenté, rotation des mots de passe admin Supabase.

---

## [2026-12-14] — Planning de cours collectifs + fiabilisation booking (prod)

### ✨ Ajouts
- **Planning de cours collectifs coachés** dans `/dispo` : cours nommés, horaires libres, coach, places,
  couleur, répétition hebdomadaire, prestation liée optionnelle.
- **Onglets** côté Sabrina (Calendrier / Planning des cours) et côté cliente (Créneaux / Planning).
- **Fermeture globale** des réservations (interrupteur « Tout fermer / Réactiver ») + **« Tout vider »**.
- Table `settings` (clé/valeur) + `lib/settings.ts`.

### 🐛 Corrections
- Séparation calendrier ↔ planning (champ `kind`) : plus de double affichage.
- Libération des verrous de créneau orphelins (`DELETE /api/slots/lock`).
- Créneau **obligatoire** côté serveur (sur place + checkout) ; panier sans cumul de quantité.
- Message « réservations fermées » correct ; annulation d'une réservation payée interdite sans remboursement.
- Sélecteur de créneaux en **fetch différé** (IntersectionObserver).
- Rotation du token magique (ancien token mort).

### 🔒 Sécurité / Perf
- RLS durcie en prod (tables booking + tokens Google Calendar).
- PWA : `/api/*` et pages internes exclus du cache ; `/tarifs` en ISR.

---


## [2026-12-12] Outil dispo Sabrina + planning client

### 🔗 Page magique `/dispo` (Sabrina, sans login)
- Accès par lien secret (`DISPO_MAGIC_TOKEN` sur Netlify, jamais en clair dans le repo)
- Grille semaine (7 jours × heures 8h-19h) : tap = proposer/retirer, boutons groupés (Matin/AM/Journée/Vider/Fermer)
- UI pro : police Inter sans-serif, fond blanc, navigation du site masquée

### 🏷️ Créneaux par type + capacité
- `AvailabilitySlot` : champs `category` (Coaching/Massages/null) + `capacity` (places)
- Sélecteur "Les deux / Coaching / Massage" + stepper places (1-10)
- Couleurs : bleu coaching, rose massage, gris "les deux"
- Badge "×N" (places) + compteur "X créneaux" par jour

### 👤 Fiche cliente (tap sur une réservation)
- Nom, date/heure, statut de paiement explicite, prestation, montant, téléphone, infos santé
- Boutons Appeler / **Annuler** / **Rembourser** (refund Stripe complet)

### 📅 Planning client refondu
- API `/api/slots/upcoming` : créneaux proposés sur 14 jours, groupés par jour
- **Uniquement les créneaux proposés** (plus de fallback hebdo)
- Type avec couleur + "X places" + décrément en direct à la sélection
- Créneau **obligatoire** (front + serveur)

### 🛡️ Sécurité
- Fenêtre "soins réservés aux femmes" avant validation (si panier contient un soin)
- Règle AGENTS.md : aucun commit/push sans autorisation
- Incident corrigé : token en clair dans une doc → Netlify secrets scan → placeholder

### ✅ Vérifié
- Chaîne logique (3 invariants : pas de périmé, pas de double-booking, pas de chevauchement)
- Annulation testée en réel (statut + libération du créneau)
- Remboursement : logique validée (test réel impossible en local, clé Stripe test)

---

## [2026-11-07] Booking déployé en production + lint réparé

### 🚀 Booking par créneaux — EN PRODUCTION
- Migration Supabase appliquée (`prisma db push`), 22 services intacts
- `feature/booking` fusionnée sur `main` (8 commits, +2865 lignes) et poussée
- Vérifié en prod : `/api/slots` renvoie de vrais créneaux (heure de Paris, pas de 30 min), catalogue OK
- Google Calendar : prêt mais inactif tant que les env vars ne sont pas posées (guide `docs/GOOGLE_CALENDAR_SETUP.md`)

### 🧹 Lint réparé
- eslint 10 → 9 (compatibilité), `.eslintignore` → `globalIgnores`, fichiers PWA générés ignorés
- Résultat : 0 erreur, 69 warnings (dette `any`/require documentée), exit 0

### 📊 Diagnostic activité
- Le paiement/réservation fonctionnait déjà : dernière vente payée le 2026-08-30
- Absence d'activité = trafic, pas panne technique

---

## [2026-09-06] Booking par créneaux (sur branche `feature/booking` — non déployé)

### 🎯 Nouveau système de réservation par créneaux (5 phases)
- **Phase 1** : schéma (durationMinutes, availability_rules, unavailabilities, startAt/endAt sur reservations) + moteur `lib/slots.ts` (UTC/DST/buffers) + API `GET /api/slots`
- **Phase 2** : sélecteur de créneau dans le formulaire + soft-lock 15 min (`SlotLock`, libération paresseuse) + validation serveur anti double-booking
- **Phase 3** : webhook Stripe durci (idempotence atomique updateMany, vérification montant, `charge.refunded`, `checkout.session.expired`, retour 500 sur erreur réelle) + emails avec date/heure + pièce jointe `.ics`
- **Phase 4** : admin mobile-first (onglet Réservations : agenda du jour, appel `tel:`, annulation, blocage 1 tap, horaires hebdo)
- **Phase 5** : Google Calendar OAuth2 (tokens chiffrés AES-256-GCM, sync bidirectionnelle, routes admin protégées)

### 📄 Documentation
- `docs/GOOGLE_CALENDAR_SETUP.md` : guide pas-à-pas Google Cloud OAuth (9 étapes, ~20 min, gratuit)
- `docs/sessions/2026-09/SESSION_2026-09-06.md` : état exact de reprise

### ⚠️ Mise en production (en attente de feu vert)
1. `npx prisma db push` (OBLIGATOIRE avant déploiement — sinon catalogue vide)
2. Merge `feature/booking` → `main` + push
3. Config Google Cloud OAuth (3 env vars)
4. Test end-to-end

### 📁 Fichiers concernés
- Nouveaux : `lib/slots.ts`, `lib/booking.ts`, `lib/ics.ts`, `lib/google-calendar.ts`, `components/slot-picker.tsx`, `components/admin/booking-manager.tsx`, `api/slots/`, `api/slots/lock/`, `api/admin/google-calendar/`
- Modifiés : `schema.prisma`, `contact-form.tsx`, `actions.ts`, `api/checkout/route.ts`, `api/webhooks/stripe/route.ts`, `lib/resend.ts`, `admin/actions.ts`, `admin-dashboard.tsx`, `validations/schemas.ts`

---

## [2026-09-05] Chantier SEO/GEO + Performance

### 🤖 SEO & GEO (optimisation moteurs de réponse IA)
- **`llms.txt` + `llms-full.txt`** : fichiers standard pour les agents IA (ChatGPT, Claude, Gemini, Perplexity)
- **robots.txt étendu** : 10 bots IA ajoutés (Google-Extended, OAI-SearchBot, MistralBot, Amazonbot, CCBot, Applebot-Extended, cohere-ai, YouBot, Meta-ExternalAgent, Bytespider), sitemap fantôme retiré
- **Pages dédiées par service** : `/services/[slug]` — 12+ pages dynamiques, JSON-LD Service + Offer (prix promo inclus) + FAQ, CTA ajout panier
- **Pages locales par ville** : `/villes/toulon`, `/villes/hyeres`, `/villes/la-seyne-sur-mer`, `/villes/la-valette-du-var` — contenu unique, quartiers, JSON-LD
- **Page `/tarifs`** : prix dynamiques depuis la DB avec promos, JSON-LD OfferCatalog
- **Page `/faq`** : FAQ en source unique (`src/data/faqs.ts`) partagée accueil/page/JSON-LD
- **Page `/a-propos`** : E-E-A-T complet (bio, chiffres, certifications), JSON-LD AboutPage
- **Blog** : `/blog` + 4 articles de fond (perte de poids, madérothérapie, coaching domicile, massage sportif) avec images de couverture, JSON-LD BlogPosting
- **JSON-LD nettoyé** : aggregateRating retiré, FAQ alignée sur le visible, email harmonisé, catalogue dynamisé
- **Sitemap** : 25+ vraies URL (services, villes, blog, tarifs, faq)
- **Avis Google** : composant `GoogleReviewLink` prêt (activation via `googleReviewsUrl`)
- **Lien #tarifs cassé** remplacé par Blog dans la navbar

### ⚡ Performance
- **ParallaxBackground** : canvas 60 fps → blobs CSS animés par le GPU (zéro JS par frame)
- **PhotoMarquee** : 24 listeners de scroll supprimés → animation CSS en boucle parfaite
- **CartProvider mémoïsé** (`useMemo`/`useCallback`) — fin des re-renders massifs de la page au panier
- **Playfair_Display supprimée** (~100 KB économisés, jamais utilisée)
- **Image OG `sab.webp` compressée** : 1 935 KB → 100 KB (-95 %)
- **Fuite rAF corrigée** dans SmoothScroller (Lenis)
- **ETags restaurés** (`generateEtags: false` retiré)
- Images marquee en `loading="lazy"` avec `sizes` précis

### 📁 Fichiers concernés
- Nouveaux : `lib/pricing.ts`, `lib/slug.ts`, `data/faqs.ts`, `data/cities.ts`, `data/blog-posts.ts`, `app/services/[slug]`, `app/villes/[slug]`, `app/tarifs`, `app/faq`, `app/a-propos`, `app/blog`, `components/service-cta.tsx`, `components/google-review-link.tsx`, `public/llms.txt`, `public/llms-full.txt`
- Supprimés : `components/ui/parallax-image.tsx`
- Modifiés : `layout.tsx`, `cart-context.tsx`, `parallax-background.tsx`, `photo-marquee.tsx`, `smooth-scroller.tsx`, `globals.css`, `sitemap.ts`, `navbar.tsx`, `footer.tsx`, `json-ld.tsx`, `next.config.ts`

---

## [2026-09-05] Audit Complet + Corrections Critiques

### 🔍 Audit (4 axes en parallèle)
- Architecture (routes, composants, schéma Prisma)
- Sécurité (API, auth, webhook Stripe, RLS)
- Frontend (Tailwind, accessibilité, performance)
- Dépendances (npm outdated, build, eslint, audit)

### 🔐 Sécurité
- **Rotation des mots de passe admin Supabase** — nouveaux mots de passe forts (20 caractères), anciens compromis neutralisés
- **`scripts/setup-admin-users.ts` sécurisé** — mots de passe via variables d'env `ADMIN_SABRINA_PASSWORD` / `ADMIN_JOHAN_PASSWORD`, plus aucun secret en dur
- **`scripts/create-admin.js` supprimé** (mot de passe en ligne de commande, obsolète)
- **`'use server'` retiré de `lib/audit.ts`** — les logs d'audit admin n'étaient plus exposés publiquement
- **`requireAdmin()` ajouté** à `getServices` / `getPromotions` (server actions publiques sans garde)
- **Secrets historiques masqués** dans CHANGELOG, ARCHITECTURE et NEWSLETTER_SETUP (clés Resend/Stripe, mots de passe DB)
- **`.env.example` re-tracké** dans Git (le modèle était ignoré par `.gitignore`)
- GitHub Push Protection a bloqué un push avec d'anciennes clés Resend — masquées puis re-poussé

### 💸 Bug de Prix Promo (critique métier)
- **Problème** : le client voyait un prix remisé sur le site mais payait le plein tarif chez Stripe
- **Fix** : création de `src/lib/pricing.ts` — logique de prix partagée entre affichage (`page.tsx`) et paiement (`api/checkout`)
- Les line items Stripe, la réservation et les emails utilisent maintenant le prix effectif remisé

### 🎨 Corrections Frontend
- **Classes Tailwind fantômes corrigées** : `accent-mint`, `accent-peach`, `training-light/dark`, `care-light/dark`, `ring` ajoutées au `@theme` — les pastilles, hovers et dégradés refonctionnent
- `user-select-none` → `select-none`, breakpoint `xs` inexistant retiré
- **Media query mobile anti-animations supprimée** — elle forçait `transition-duration: 0.01ms` sur mobile et cassait le crossfade du marquee
- **Keyframes d'entrée maison** ajoutées (`animate-in`, `fade-in`, `zoom-in`, `slide-in-*`) en remplacement du plugin tailwindcss-animate absent

### ✅ Validation
- **Build** : OK ✅
- **Push** : `origin/main` ✅

### 📁 Fichiers concernés
- `src/lib/pricing.ts` (nouveau)
- `src/app/api/checkout/route.ts`
- `src/app/page.tsx`
- `src/lib/audit.ts`
- `src/app/admin/actions.ts`
- `src/app/globals.css`
- `src/components/ui/marquee.tsx`, `testimonials.tsx`, `promo-banner.tsx`
- `scripts/setup-admin-users.ts`, suppression `create-admin.js`
- `.gitignore`, `.env.example`
- Docs : CHANGELOG, ARCHITECTURE, CREDENTIAL_ROTATION, NEWSLETTER_SETUP

---

## [2026-07-09] Refonte Excalidraw + Formulaire Réservation/Vente

### 🎨 Refonte Visuelle Globale
- **Style Excalidraw** appliqué sur l'ensemble du site — rendu dessin moderne avec bordures irrégulières et ombres douces
- **Palette pastel** — dégradés adoucis sur titres, icônes et éléments visuels
- **Typographie manuscrite** — Comic Neue importée et appliquée comme police secondaire
- **Textures papier** — fond légèrement texturé pour renforcer l'ambiance dessin

### 🧹 Suppression des Éléments Parasites
- Retrait des badges "plus que X places disponibles" sur les cartes de prestations
- Retrait des compteurs d'urgence dans la section contact
- La section massage ambiance est devenue un badge informatif centré et non-cliquable

### 🛒 Cartes de Vente Optimisées
- Taille réduite et réorganisée sur mobile tout en gardant titre, description, avantages, prix et bouton
- Correction des collisions entre les cartes mises en avant (Top Choix / Best Value)
- Badge économie "-XX€" légèrement agrandi sur mobile pour plus de lisibilité

### 📅 Formulaire de Contact → Formulaire de Réservation
- Suppression de la section "intéressé par coaching / massage / autre demande"
- Suppression du champ "votre message"
- Ajout d'un champ "date souhaitée"
- Ajout d'un toggle :
  - **Réserver uniquement** → règlement sur place en main propre
  - **Réserver et payer** → CB, PayPal ou Klarna 3x sans frais
- Formulaire pleine largeur sur mobile
- Titre mis à jour : "Réservation"

### 📸 Instagram
- Icône Instagram ajoutée dans la navbar (desktop et mobile)
- Lien Instagram sorti de l'accordéon "Qui est Sabrina ?" et visible en permanence en dessous

### 🎬 Animation Marquee Mobile
- Remplacement de l'animation par un fondu en deux spans fixes
- Suppression du clignotement au changement de mot
- Suppression de l'effet de vague/bordure blanche

### ✅ Validation
- **Build** : OK ✅
- **Push** : `origin/main` ✅

### 📁 Fichiers concernés
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/components/ui/abstract-shape.tsx`
- `src/components/service-card.tsx`
- `src/components/sections/massage-ambiance.tsx`
- `src/components/contact-form.tsx`
- `src/components/navbar.tsx`
- `src/components/about-section.tsx`
- `src/components/ui/marquee.tsx`
- `src/app/actions.ts`

---

## [2026-06-28] Supabase Anti-Pause — Workflow Renforcé

### 🚨 Contexte
- **Projet Supabase mis en pause** par inactivité du free tier
- **Réactivation manuelle** réussie via le dashboard Supabase
- L'ancien workflow (ping API tous les 3 jours + `SELECT`) s'avérait **insuffisant** pour garder le projet actif

### ✅ Implémenté

#### 1. Table `health_checks` dédiée
- Ajout du modèle `HealthCheck` dans `prisma/schema.prisma`
- Synchronisation via `prisma db push`
- Stockage des pings quotidiens avec timestamp et source

#### 2. Workflow GitHub Actions renforcé
- **Fréquence** : `0 6 * * *` — tous les jours à 6h UTC (au lieu de tous les 3 jours)
- **Écriture DB** : `POST /rest/v1/health_checks` avec `SUPABASE_ANON_KEY`
- **Lecture DB** : `GET /rest/v1/health_checks` avec `SUPABASE_ANON_KEY` (vérifie l'accès public)
- **Alerte email** : conservée, déclenchée uniquement en cas d'échec

#### 3. Sécurité RLS
- Activation de **Row Level Security** sur `public.health_checks`
- Policy `SELECT` publique pour la vérification avec `anon` key
- Policy `INSERT` publique restreinte à `source = 'github-actions'` (empêche l'insertion de données arbitraires)

### ✅ Validation
- **Run manuel #14+** : succès ✅
- **Écriture DB** : HTTP 201 confirmé en production
- **Lecture DB** : HTTP 200 confirmé en production
- **Alerte RLS** Supabase sur `public.health_checks` résolue

### 🔐 Secrets requis
Assure-toi que ces secrets sont bien configurés dans GitHub :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` ⭐ **nouveau**
- `RESEND_API_KEY`

### 📁 Fichiers concernés
- `.github/workflows/keep-supabase-alive.yml` (modifié)
- `prisma/schema.prisma` (modifié)
- `docs/PROJECT_CONTEXT.md` (mis à jour)

---

## [2026-05-30] Session Infra — Vérification & Monitoring

### ✅ Vérifications effectuées
- **Connexion Prisma** : `prisma.service.count()` → 20 services ✅
- **API Supabase REST** : Ping HTTP 200 confirmé ✅
- **Workflow GitHub Actions** : Test manuel réussi (9s) ✅
- **Secrets GitHub** : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `RESEND_API_KEY` confirmés
- **Variables `.env.local`** : `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY` confirmées

### 📝 Informations clarifiées
- **Fréquence ping** : Tous les **3 jours** (cron `0 0 */3 * *`) — pas 6
- **Alerte email** : Envoyée **uniquement en cas d'échec** (`if: failure()`)
- **Destinataire** : `johan.dev.pro@gmail.com`
- **Expéditeur** : `contact@sab-fit.com` via Resend

### 📁 Fichiers concernés
- `.github/workflows/keep-supabase-alive.yml` (existant, non modifié)
- `prisma/schema.prisma` (existant, non modifié)
- `docs/sessions/2026-05/SESSION_2026-05-30.md` (créé)
- `docs/PROJECT_CONTEXT.md` (mis à jour)

**Aucun fichier de code modifié** — session de vérification/diagnostic uniquement.

---

## 🎯 Vue d'Ensemble Rapide

### Status Production
| Composant | Status | URL/Info |
|-----------|--------|----------|
| **Site Web** | ✅ EN LIGNE | https://www.sab-fit.com |
| **Domaine** | ✅ Actif | sab-fit.com (Infomaniak) |
| **Hébergement** | ✅ Déployé | Netlify |
| **Base de Données** | ✅ Opérationnelle | Supabase PostgreSQL |
| **Authentification** | ✅ Active | Supabase Auth (2 users) |
| **Paiements** | ✅ LIVE | Stripe (LIVE keys) + Klarna 3x |
| **Emails** | ✅ Actif | Resend (domaine sab-fit.com vérifié) |
| **SSL/HTTPS** | ✅ Actif | Certificat Netlify |
| **RLS Database** | ✅ Activé | Toutes les tables protégées |

### Checklist Développement Complète

#### ✅ Phase 1: Sécurité & Authentification (27 Jan)
- [x] Système d'authentification Supabase avec rôles
- [x] Middleware de protection des routes /admin
- [x] Page de login fonctionnelle
- [x] Création de 2 utilisateurs admin (Sabrina + Developer)
- [x] Validation Zod sur tous les inputs
- [x] Audit de sécurité complet du code
- [x] Server-side validation des prix Stripe
- [x] Protection contre manipulation de prix côté client

#### ✅ Phase 2: Newsletter & Emails (27 Jan)
- [x] Modèle NewsletterSubscriber (RGPD compliant)
- [x] Intégration newsletter dans Stripe checkout
- [x] Webhook Stripe pour capture des abonnements
- [x] Dashboard admin - Onglet Newsletter
- [x] Migration vers Resend (remplace FormSubmit.co)
- [x] Templates HTML professionnels pour emails
- [x] Double envoi (notification Sabrina + confirmation client)
- [x] Panier intégré dans le formulaire de contact
- [x] Page CGU complète (mentions légales + RGPD)

#### ✅ Phase 3: Production Deployment (29 Jan)
- [x] Achat et configuration domaine sab-fit.com
- [x] Configuration DNS sur Infomaniak
- [x] Déploiement Netlify avec 20 variables d'environnement
- [x] Stripe LIVE - Configuration compte production
- [x] Stripe LIVE - Création et configuration webhook
- [x] Séparation TEST (local) / LIVE (production)
- [x] Rotation clé Resend (sécurité GitHub)
- [x] Configuration DNS Resend pour domaine
- [x] Résolution erreur "Invalid API key" en production
- [x] Activation Row Level Security (RLS) sur Supabase
- [x] Politiques RLS pour toutes les tables

#### ✅ Phase 4: Documentation (29 Jan)
- [x] ARCHITECTURE.md - Documentation technique complète (786 lignes)
- [x] CHANGELOG.md - Historique complet de développement
- [x] .env.production - Template variables production
- [x] CREDENTIAL_ROTATION.md - Nettoyage secrets exposés
- [x] enable-rls.sql - Script SQL pour activer RLS

#### ✅ Phase 5: Marketing & Conversion (Mai 2026)
- [x] Refonte complète des 20 services avec copywriting marketing
- [x] Carrousel hero moderne (5 images WebP, autoplay, navigation)
- [x] Photo marquee double rangée (87 images optimisées)
- [x] Scarcity badge avec compteur de disponibilité live
- [x] Badges économies et prix barrés sur toutes les cards
- [x] Badge Klarna "3x sans frais" conditionnel (≥35€)
- [x] CTA "AJOUTER AU PANIER" redesigné
- [x] 4 nouveaux services massage (Madérothérapie, Lymphatique, Glow Recovery)
- [x] Paiement Klarna 3x intégré (bouton + checkout + emails)
- [x] Seed Prisma sécurisé (upsert, pas de suppression)
- [x] Service "Massage ciblé 30min/45€" ajouté en base

#### ⏳ Tâches en Attente
- [x] **PRIORITÉ HAUTE**: Domaine Resend vérifié ✅
- [x] **PRIORITÉ HAUTE**: Email contact@sab-fit.com configuré ✅
- [x] **PRIORITÉ HAUTE**: FROM_EMAIL mis à jour dans src/lib/resend.ts ✅
- [ ] **PRIORITÉ MOYENNE**: Google Business Profile pour SEO local
- [ ] **PRIORITÉ MOYENNE**: Tester intégration PayPal en production
- [ ] **PRIORITÉ BASSE**: Analytics (Google Analytics / Plausible)
- [ ] **PRIORITÉ BASSE**: Monitoring erreurs (Sentry)

### Contacts & Accès Rapides

#### Services Configurés
| Service | URL Dashboard | Email / Compte |
|---------|---------------|----------------|
| **Netlify** | https://app.netlify.com | johan.dev.pro@gmail.com |
| **Supabase** | https://supabase.com/dashboard | johan.dev.pro@gmail.com |
| **Stripe** | https://dashboard.stripe.com | sabcompan8306@gmail.com |
| **Resend** | https://resend.com/domains | johan.dev.pro@gmail.com |
| **Infomaniak** | https://www.infomaniak.com | (compte domaine) |

#### Identifiants Admin
| Utilisateur | Email | Rôle |
|-------------|-------|------|
| **Sabrina** | sabcompan8306@gmail.com | ADMIN |
| **Developer** | johan.dev.pro@gmail.com | DEVELOPER |

#### Variables Critiques
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://abfhvkrrlnuldwgzpxaj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Stripe LIVE (Production uniquement)
STRIPE_SECRET_KEY=sk_live_XXX_MASQUEE
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_XXX_MASQUEE
STRIPE_WEBHOOK_SECRET=(obtenu de Stripe webhook)

# Stripe TEST (Local uniquement)
STRIPE_SECRET_KEY=sk_test_XXX_MASQUEE
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_XXX_MASQUEE

# Resend
RESEND_API_KEY=re_XXXXXXXX_REMPLACEE_APRES_ROTATION

# Database
DATABASE_URL=postgresql://postgres:MOT_DE_PASSE@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

### Métriques

#### Temps de Développement
- **Session 1 (27 Jan)**: ~4-5 heures - Sécurité & Authentification
- **Session 2 (29 Jan)**: ~3-4 heures - Production Deployment

#### Lignes de Code Ajoutées/Modifiées
- **Fichiers créés**: 12 nouveaux fichiers
- **Fichiers modifiés**: 18 fichiers
- **Documentation**: 4 fichiers .md (1500+ lignes)
- **Scripts**: 2 scripts (setup-admin-users.ts, enable-rls.sql)

#### Tests Effectués
- ✅ Authentification admin (local + production)
- ✅ CRUD services via dashboard
- ✅ Ajout au panier et checkout flow
- ✅ Envoi emails (Resend)
- ✅ Webhook Stripe (test local)
- ✅ RLS policies (accès public/service_role)
- ⏳ Paiement réel (en attente)

---

## [Production Release] - 2026-01-29 🚀

**Status**: ✅ EN LIGNE sur https://www.sab-fit.com

### 🎯 Objectifs de la Session
- Configurer tous les services de production (Stripe LIVE, Netlify, domaine)
- Déployer l'application en production
- Résoudre les problèmes de sécurité (RLS Supabase)
- Créer la documentation technique complète

---

### ✅ Configurations Production Complétées

#### 1. Stripe LIVE - Configuration Complète
- ✅ Création compte Stripe production
- ✅ Clés LIVE configurées sur Netlify
  - `STRIPE_SECRET_KEY`: sk_live_XXX_MASQUEE
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: pk_live_XXX_MASQUEE
- ✅ Webhook configuré: https://www.sab-fit.com/api/webhooks/stripe
- ✅ Signature webhook obtenue et configurée
- ✅ Événements écoutés: `checkout.session.completed`
- ✅ Séparation TEST (local) / LIVE (production) dans .env

**Fichiers modifiés**:
- `.env` et `.env.local`: Clés TEST uniquement (commentaires LIVE)
- `.env.production`: Clés LIVE pour Netlify

#### 2. Domaine et Hébergement
- ✅ Domaine acheté: **sab-fit.com**
- ✅ DNS configurés sur Infomaniak
- ✅ SSL/HTTPS activé automatiquement par Netlify
- ✅ Site accessible: https://www.sab-fit.com
- ✅ Variables d'environnement importées sur Netlify (20 variables)

#### 3. Sécurité Resend (Rotation de Clé)
**Problème**: GitHub a détecté une clé API exposée dans le repository
- ❌ Ancienne clé révoquée: `re_XXX_ANCIENNE_CLE_REVOQUEE`
- ✅ Nouvelle clé créée: `re_XXX_NOUVELLE_CLE`
- ✅ Permission: "Sending Access" (recommandé pour sécurité)
- ✅ Fichiers nettoyés: docs/CREDENTIAL_ROTATION.md, .env, .env.local, .env.production
- ✅ DNS Resend configurés sur Infomaniak pour sab-fit.com
- ⏳ En attente: Vérification du domaine (propagation DNS 24-48h)

**Fichiers modifiés**:
- `docs/CREDENTIAL_ROTATION.md`: Placeholders au lieu de vraies clés
- `.env`, `.env.local`, `.env.production`: Nouvelle clé Resend

#### 4. Row Level Security (RLS) Supabase
**Problème**: 6 alertes de sécurité Supabase - RLS désactivé sur toutes les tables

**Solution implémentée**: Script SQL complet pour activer RLS + politiques

**Fichier créé**: `scripts/enable-rls.sql` (79 lignes)

**Politiques de sécurité**:
- ✅ `services`: Lecture publique, écriture service_role uniquement
- ✅ `promotions`: Lecture publique, écriture service_role uniquement
- ✅ `orders`: Accès service_role uniquement (données sensibles)
- ✅ `newsletter_subscribers`: Accès service_role uniquement (RGPD)

**Commande exécutée** (via Supabase SQL Editor):
```sql
-- Activation RLS sur 4 tables
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- + Politiques détaillées pour chaque table
```

---

### 🐛 Problèmes Résolus (Session 2)

#### Erreur 1: Webhook URL Incorrecte
**Symptômes**: Webhook Stripe mal configuré
- ❌ URL initiale incorrecte: `https://sab-fit.com/api/webhook`
- ✅ URL corrigée: `https://www.sab-fit.com/api/webhooks/stripe`

**Problèmes identifiés**:
1. Manque du sous-domaine `www.`
2. Mauvais chemin: `/api/webhook` au lieu de `/api/webhooks/stripe`

**Résolution**: User a recréé le webhook avec la bonne URL

---

#### Erreur 2: Invalid API Key en Production
**Symptômes**: Erreur "Invalid api key" lors de la connexion admin sur www.sab-fit.com

**Cause**: Variables d'environnement Supabase mal configurées sur Netlify

**Diagnostic**:
```
NEXT_PUBLIC_SUPABASE_URL=https://abfhvkrrlnuldwgzpxaj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (vérifier pas d'espaces)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (vérifier pas de troncature)
```

**Résolution**:
- Vérification de toutes les variables sur Netlify
- Redéploiement après correction
- ✅ Connexion admin fonctionnelle

---

#### Erreur 3: Services Disparus en Production
**Symptômes**: "toute les offres que j'avais crée on disparu"

**Cause**: Liée à l'erreur #2 (Invalid API key empêchant l'accès DB)

**Résolution**: Après correction des variables Supabase, les services sont réapparus

---

#### Erreur 4: Clés Stripe LIVE en Local
**Symptômes**: User avait décommenté les clés LIVE dans `.env.local`

**Risque**: Transactions réelles lors des tests locaux

**Résolution**:
- Re-commenté les clés LIVE dans `.env.local`
- Gardé uniquement les clés TEST actives pour développement
- Documentation ajoutée pour éviter future confusion

**Fichier modifié**: `.env.local` (lignes 23-25)

---

#### Erreur 5: Confusion Variables Webhook
**Symptômes**: User demande "je lui donne la clé privé de stripe?" pour webhook

**Cause**: Confusion sur le sens du webhook secret

**Clarification fournie**:
- ❌ FAUX: On ne donne PAS de clé À Stripe
- ✅ VRAI: Stripe DONNE une clé signature à nous
- Cette clé sert à vérifier que les webhooks viennent bien de Stripe

---

### 📚 Documentation Créée (Session 2)

#### 1. ARCHITECTURE.md (786 lignes)
**Fichier**: `docs/ARCHITECTURE.md`

**Contenu complet**:
- Vue d'ensemble du système (ASCII diagram)
- Stack technique détaillée
- Architecture Next.js App Router
- Flux d'authentification (diagramme séquence)
- Flux de paiement Stripe (diagramme séquence)
- Flux webhook (diagramme séquence)
- Flux newsletter (diagramme séquence)
- Système d'emails avec Resend
- Schéma base de données Prisma
- Configuration déploiement Netlify
- Sécurité et bonnes pratiques
- Structure de fichiers complète
- Flows utilisateur détaillés
- Configuration environnement
- Tests et monitoring

**Diagrammes ASCII inclus**:
```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   Client    │─────▶│   Next.js    │─────▶│  Supabase   │
│  (Browser)  │      │ (App Router) │      │   (Auth)    │
└─────────────┘      └──────────────┘      └─────────────┘
       │                     │                      │
       │                     ├─────────────────────▶│
       │                     │                      │  PostgreSQL
       │                     │     Stripe API       └─────────────┘
       │                     ├─────────────────────▶
       │                     │                      ┌─────────────┐
       │                     │     Resend API       │   Stripe    │
       │                     ├─────────────────────▶│  (Payment)  │
       │                     │                      └─────────────┘
       └────────────────────▶│                      ┌─────────────┐
                Netlify      │                      │   Resend    │
              (Hosting)      │                      │   (Email)   │
                             └─────────────────────▶└─────────────┘
```

#### 2. CHANGELOG.md (Ce fichier)
Historique complet de toutes les sessions de développement

#### 3. .env.production
Template pour les variables de production sur Netlify

---

### 🔄 Tests Effectués

#### Tests de Production
- ✅ Connexion admin sur www.sab-fit.com
- ✅ Création/modification de services
- ✅ Affichage des services sur la page principale
- ✅ Ajout au panier fonctionnel
- ✅ Formulaire de contact opérationnel
- ⏳ Test paiement réel (à faire avec petit montant)

#### Tests de Sécurité
- ✅ Accès /admin sans authentification → Redirige vers /login
- ✅ Accès /admin avec email non autorisé → Redirige vers /
- ✅ RLS activé sur toutes les tables sensibles
- ✅ Service role key jamais exposée côté client
- ✅ Validation Zod sur tous les inputs

---

### 📊 État Actuel de Production

#### Services Configurés
| Service | Status | Environnement | Notes |
|---------|--------|---------------|-------|
| Netlify | ✅ LIVE | Production | www.sab-fit.com |
| Supabase Auth | ✅ LIVE | Production | RLS activé |
| Supabase DB | ✅ LIVE | Production | Port 6543 (Pooler) |
| Stripe | ✅ LIVE | Production | Webhook configuré |
| Resend | ✅ LIVE | Production | Domaine en vérification |
| DNS | ✅ LIVE | Infomaniak | SSL actif |

#### Variables d'Environnement Netlify (20)
```
DATABASE_URL                          ✅
DIRECT_URL                            ✅
NEXT_PUBLIC_SUPABASE_URL              ✅
NEXT_PUBLIC_SUPABASE_ANON_KEY         ✅
SUPABASE_SERVICE_ROLE_KEY             ✅
STRIPE_SECRET_KEY                     ✅ (LIVE)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY    ✅ (LIVE)
STRIPE_WEBHOOK_SECRET                 ✅
RESEND_API_KEY                        ✅
NEXT_PUBLIC_URL                       ✅
```

#### Utilisateurs Admin Créés
1. **Sabrina** (ADMIN)
   - Email: sabcompan8306@gmail.com
   - Role: ADMIN
   - Accès: Dashboard complet

2. **Developer** (DEVELOPER)
   - Email: johan.dev.pro@gmail.com
   - Role: DEVELOPER
   - Accès: Dashboard complet

---

### 📝 Tâches en Attente

#### Priorité Haute
- [ ] **Vérifier domaine Resend**: Attendre propagation DNS (24-48h), puis vérifier sur dashboard Resend
- [ ] **Créer email professionnel**: contact@sab-fit.com (ce soir selon user)
- [ ] **Mettre à jour FROM_EMAIL**: Remplacer `onboarding@resend.dev` par `contact@sab-fit.com` dans `src/lib/resend.ts`
- [ ] **Test paiement réel**: Effectuer un premier paiement test avec petit montant (5€)

#### Priorité Moyenne
- [ ] **Google Business Profile**: Créer profil pour référencement local
- [ ] **Ajouter services réels**: Sabrina doit ajouter ses offres via dashboard admin
- [ ] **Tester PayPal**: Vérifier intégration PayPal en production

#### Priorité Basse
- [ ] **Analytics**: Ajouter Google Analytics ou Plausible
- [ ] **Monitoring**: Configurer alertes pour erreurs production (Sentry)

---

## [Security Release] - 2026-01-27 🔒

**Status**: ✅ COMPLÉTÉ - Système d'authentification et sécurité implémentés

### 🎯 Objectifs de la Session
- Sécuriser le dashboard admin (actuellement accessible publiquement)
- Créer système de login avec credentials pour Sabrina (admin) et developer
- Audit de sécurité complet du code
- Intégration Stripe pour paiements

---

### ✅ Fonctionnalités Majeures Implémentées

#### 1. Système d'Authentification Supabase
**Nouveau système role-based avec Supabase Auth**

**Fichier créé**: `src/lib/auth/roles.ts` (55 lignes)
```typescript
export enum Role {
  ADMIN = 'ADMIN',
  DEVELOPER = 'DEVELOPER'
}

export function hasAdminAccess(user: User | null): boolean {
  const role = getUserRole(user)
  return role === Role.ADMIN || role === Role.DEVELOPER
}
```

**Fonctionnalités**:
- ✅ Enum des rôles (ADMIN, DEVELOPER)
- ✅ Fonction `getUserRole()` - récupère le rôle depuis `app_metadata`
- ✅ Fonction `hasAdminAccess()` - vérifie si user a accès admin
- ✅ Fonction `isAuthorizedEmail()` - whitelist d'emails autorisés
- ✅ Logs de sécurité pour tentatives d'accès non autorisées

---

#### 2. Middleware de Protection
**Fichier modifié**: `src/lib/supabase/middleware.ts`

**Protection implémentée**:
```typescript
if (request.nextUrl.pathname.startsWith('/admin')) {
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    console.log('❌ Accès refusé: Utilisateur non authentifié')
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (!hasAdminAccess(user)) {
    console.warn(`⚠️  Tentative d'accès non autorisée par ${user.email}`)
    return NextResponse.redirect(new URL('/', request.url))
  }

  console.log(`✅ Accès admin autorisé pour ${user.email}`)
}
```

**Comportement**:
- Non authentifié → Redirige vers `/login`
- Email non autorisé → Redirige vers `/`
- Admin/Developer → Accès accordé avec log

---

#### 3. Dashboard Admin Sécurisé
**Fichier modifié**: `src/app/admin/page.tsx`

**Changements**:
```typescript
export const dynamic = 'force-dynamic' // Désactive cache Next.js

export default async function AdminPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')
  if (!hasAdminAccess(user)) redirect('/')

  // Double vérification server-side
  // ...
}
```

**Sécurité**:
- ✅ Server Component (pas de code client)
- ✅ Force dynamic rendering (pas de cache)
- ✅ Double vérification: middleware + page
- ✅ Redirection explicite si non autorisé

---

#### 4. Newsletter System (RGPD Compliant)
**Contexte**: User a demandé si besoin de comptes clients → Recommandé newsletter à la place

**Fichier modifié**: `prisma/schema.prisma`
```prisma
model NewsletterSubscriber {
  id                String    @id @default(cuid())
  email             String    @unique
  name              String?
  source            String    @default("checkout")
  isSubscribed      Boolean   @default(true)
  unsubscribeToken  String    @unique @default(cuid())
  subscribedAt      DateTime  @default(now())
  unsubscribedAt    DateTime?
  consentGiven      Boolean   @default(true)
  ipAddress         String?

  @@map("newsletter_subscribers")
}
```

**Fonctionnalités RGPD**:
- ✅ Token de désinscription unique
- ✅ Consentement explicite enregistré
- ✅ Source de souscription trackée (checkout, formulaire, etc.)
- ✅ Date de souscription et désinscription
- ✅ IP address optionnelle pour audit

**Intégration Stripe Checkout**:
**Fichier modifié**: `src/app/api/checkout/route.ts`

Ajout d'un champ custom dans Stripe Checkout:
```typescript
custom_fields: [{
  key: 'newsletter_consent',
  label: {
    type: 'custom',
    custom: '📧 Recevoir nos offres par email'
  },
  type: 'dropdown',
  dropdown: {
    options: [
      { label: 'Oui, je m\'abonne', value: 'yes' },
      { label: 'Non merci', value: 'no' }
    ]
  }
}]
```

**Webhook Newsletter**:
**Fichier modifié**: `src/app/api/webhooks/stripe/route.ts`

Capture du consentement après paiement:
```typescript
const newsletterField = customFields.find(
  (field: any) => field.key === 'newsletter_consent'
)

if (newsletterField?.dropdown?.value === 'yes' && session.customer_details?.email) {
  await prisma.newsletterSubscriber.create({
    data: {
      email: session.customer_details.email,
      name: session.customer_details.name || '',
      source: 'checkout',
      consentGiven: true,
      isSubscribed: true
    }
  })
}
```

**Dashboard Admin - Onglet Newsletter**:
**Fichier modifié**: `src/components/admin/admin-dashboard.tsx`

Nouvel onglet "Newsletter" dans le dashboard avec:
- ✅ Liste des inscrits avec email, date, source
- ✅ Statistiques (total, nouveaux ce mois, taux de désabonnement)
- ✅ Bouton "Exporter CSV" (futur)
- ✅ Design cohérent avec le reste du dashboard

---

#### 5. Système d'Emails avec Resend
**Contexte**: Migration de FormSubmit.co vers Resend (plus professionnel)

**Fichier créé**: `src/lib/resend.ts` (287 lignes)

**Emails implémentés**:

**A. Email à Sabrina (Notification)**:
```typescript
export async function sendReservationToSabrina({
  customerName,
  customerEmail,
  customerPhone,
  message,
  cartItems,
  total,
})
```
- Design HTML professionnel avec logo
- Tableau des services commandés
- Informations client complètes
- Total de la commande
- Footer avec lien désabonnement

**B. Email au Client (Confirmation)**:
```typescript
export async function sendConfirmationToCustomer({
  customerName,
  customerEmail,
  message,
  cartItems,
  total,
})
```
- Message de remerciement personnalisé
- Résumé de la commande
- Coordonnées de Sabrina
- Branding Sab-Fit cohérent

**Fichier modifié**: `src/app/actions.ts`

Migration du formulaire de contact vers Resend:
```typescript
export async function sendContactEmail(prevState: any, formData: FormData) {
  // ... validation Zod ...

  // 1. Email à Sabrina
  await sendReservationToSabrina({ ... })

  // 2. Email au client
  await sendConfirmationToCustomer({ ... })

  return { success: true, message: '✅ Réservation envoyée !' }
}
```

---

#### 6. Panier Intégré au Formulaire
**Contexte**: Meilleure UX - éviter double saisie (formulaire + Stripe)

**Fichier modifié**: `src/components/contact-form.tsx`

**Changements**:
- ✅ Champ caché avec données du panier en JSON
- ✅ Clear automatique du panier après succès
- ✅ Confettis 🎉 après envoi réussi
- ✅ Toast de confirmation

**Fichier modifié**: `src/components/ui/floating-cart.tsx`

**Changement de comportement**:
```typescript
const handleCheckout = () => {
  // AVANT: Redirection vers Stripe
  // window.location.href = '/api/checkout'

  // APRÈS: Scroll vers formulaire de contact
  const contactSection = document.getElementById('contact')
  if (contactSection) {
    contactSection.scrollIntoView({ behavior: 'smooth' })
    // Effet visuel ring temporaire
    contactSection.classList.add('ring-4', 'ring-blue-500/30')
  }
}
```

---

#### 7. Validation Zod Renforcée
**Fichier créé**: `src/lib/validations/schemas.ts` (104 lignes)

**Schémas créés**:
```typescript
// Services
export const serviceSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(2000),
  price: z.number().positive().max(10000),
  duration: z.number().int().positive().max(600),
  category: z.enum(['MASSAGE', 'CURE', 'MIXRUNNING', 'OTHER']),
  isActive: z.boolean().default(true)
})

// Checkout (fix pour IDs existants)
export const checkoutItemSchema = z.object({
  id: z.string().min(1, 'ID de service requis').max(100),
  quantity: z.number().int().positive().default(1)
})

// Promotions
export const promotionSchema = z.object({
  title: z.string().min(3).max(100),
  discount: z.number().int().min(1).max(100),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  isActive: z.boolean().default(true)
})

// Contact Form
export const contactFormSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().regex(/^[\d\s\+\-\(\)]+$/),
  message: z.string().min(10).max(1000),
  cart: z.string().optional()
})
```

**Usage dans API routes**:
```typescript
// src/app/api/services/route.ts
const validatedData = serviceSchema.parse(body)
```

**Gestion d'erreurs améliorée**:
```typescript
try {
  const data = schema.parse(input)
} catch (error) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0].message }, // Utilise .issues pas .errors
      { status: 400 }
    )
  }
}
```

---

#### 8. Sécurité Stripe - Validation Serveur
**Fichier modifié**: `src/app/api/checkout/route.ts`

**Problème**: Client pouvait envoyer n'importe quel prix

**Solution**: Fetch des prix depuis la DB côté serveur
```typescript
// ❌ AVANT (Vulnérable)
const items = body.items.map(item => ({
  price: item.price, // Prix venant du client !!
  quantity: item.quantity
}))

// ✅ APRÈS (Sécurisé)
const { items } = checkoutSchema.parse(body) // Client envoie juste IDs

const servicesFromDb = await prisma.service.findMany({
  where: { id: { in: serviceIds } }
})

const line_items = servicesFromDb.map(service => ({
  price_data: {
    currency: 'eur',
    product_data: { name: service.title },
    unit_amount: Math.round(service.price * 100) // Prix depuis DB
  },
  quantity: 1
}))
```

---

#### 9. Script Setup Admin Users
**Fichier créé**: `scripts/setup-admin-users.ts` (93 lignes)

**Utilisateurs créés** (mots de passe fournis via variables d'environnement, jamais en dur dans le code):
```typescript
const ADMIN_USERS: AdminUser[] = [
  {
    email: 'sabcompan8306@gmail.com',
    password: process.env.ADMIN_SABRINA_PASSWORD || '',
    name: 'Sabrina',
    role: 'ADMIN'
  },
  {
    email: 'johan.dev.pro@gmail.com',
    password: process.env.ADMIN_JOHAN_PASSWORD || '',
    name: 'Developer',
    role: 'DEVELOPER'
  }
]
```

**Fonctionnalités du script**:
- ✅ Création des utilisateurs via Supabase Admin API
- ✅ Ajout du rôle dans `app_metadata`
- ✅ Confirmation par email désactivée (auto-confirm)
- ✅ Gestion des erreurs (utilisateur déjà existant)
- ✅ Logs détaillés du processus

**Commande d'exécution**:
```bash
npx tsx scripts/setup-admin-users.ts
```

---

#### 10. Page CGU (RGPD)
**Fichier créé**: `src/app/cgu/page.tsx` (358 lignes)

**Contenu légal complet**:
1. **Mentions Légales**
   - Éditeur du site
   - Hébergement
   - Contact

2. **Conditions d'Utilisation**
   - Acceptation des CGU
   - Description des services
   - Modification des CGU

3. **Protection des Données (RGPD)**
   - Données collectées
   - Finalités du traitement
   - Base légale
   - Durée de conservation
   - Droits des utilisateurs (accès, rectification, effacement, etc.)
   - Contact DPO

4. **Cookies**
   - Types de cookies utilisés
   - Gestion du consentement

5. **Propriété Intellectuelle**

6. **Responsabilité**

---

### 🐛 Problèmes Résolus (Session 1)

#### Erreur 1: TypeScript - ZodError.errors
**Symptômes**:
```
Property 'errors' does not exist on type 'ZodError<unknown>'
```

**Cause**: Mauvaise propriété utilisée sur ZodError

**Fix**:
```typescript
// ❌ AVANT
if (error instanceof ZodError) {
  return { error: error.errors[0].message }
}

// ✅ APRÈS
if (error instanceof ZodError) {
  return { error: error.issues[0].message }
}
```

**Fichiers corrigés**:
- `src/app/admin/actions.ts`
- `src/app/api/checkout/route.ts`
- `src/app/api/services/route.ts`

---

#### Erreur 2: Prisma Authentication Failed
**Symptômes**:
```
P1000: Authentication failed against database server at `db.abfhvkrrlnuldwgzpxaj.supabase.co`
```

**Cause**: Symbole @ dans le mot de passe non encodé en URL

**Mot de passe**: `ANCIEN_MOT_DE_PASSE_DB`

**Fix dans .env**:
```bash
# ❌ AVANT
DATABASE_URL="postgresql://postgres:MOT_DE_PASSE@db..."
DIRECT_URL="postgresql://postgres:MOT_DE_PASSE@db..."

# ✅ APRÈS
DATABASE_URL="postgresql://postgres:MOT_DE_PASSE_URL_ENCODE@db..."
DIRECT_URL="postgresql://postgres:MOT_DE_PASSE_URL_ENCODE@db..."
```

**Encodage**: @ → %40 (URL encoding)

---

#### Erreur 3: Port 5432 Unreachable depuis WSL
**Symptômes**:
```
P1001: Can't reach database server at `db.xxx.supabase.co:5432`
```

**Cause**: Restrictions réseau WSL empêchant connexion directe port 5432

**Solution**: Utiliser PowerShell Windows au lieu de WSL
```powershell
# Dans PowerShell (pas WSL)
npx prisma db push
npx prisma generate
```

**Résultat**: ✅ Synchronisation réussie

---

#### Erreur 4: Checkout ID Validation Trop Stricte
**Symptômes**: User a reporté erreur lors de l'ajout au panier
> "quand jai add un service au panier"

**Cause**: Validation `.cuid()` trop stricte pour IDs existants

**Fix dans schemas.ts**:
```typescript
// ❌ AVANT
export const checkoutItemSchema = z.object({
  id: z.string().cuid('ID de service invalide')
})

// ✅ APRÈS
export const checkoutItemSchema = z.object({
  id: z.string().min(1, 'ID de service requis').max(100, 'ID trop long')
})
```

---

#### Erreur 5: Stripe Custom Field Label Trop Long
**Symptômes**: Erreur Stripe lors de création checkout session

**Erreur**:
```
Invalid string: 📧 Je souhaite recevoir les offres... must be at most 50 characters
```

**Cause**: Label newsletter trop long (80+ caractères), limite Stripe = 50

**Fix**:
```typescript
// ❌ AVANT (80 caractères)
custom: '📧 Je souhaite recevoir les offres et nouveautés par email'

// ✅ APRÈS (32 caractères)
custom: '📧 Recevoir nos offres par email'
```

---

### 🔒 Améliorations de Sécurité

#### 1. Rate Limiting (Basique)
**Fichier**: `src/lib/rate-limit.ts` (créé)

**Implémentation**:
```typescript
const rateLimit = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(identifier: string, limit = 10, windowMs = 60000) {
  const now = Date.now()
  const record = rateLimit.get(identifier)

  if (!record || now > record.resetTime) {
    rateLimit.set(identifier, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (record.count >= limit) {
    return false // Rate limit atteint
  }

  record.count++
  return true
}
```

**Usage**:
```typescript
// Dans API routes
if (!checkRateLimit(request.ip || 'anonymous', 10, 60000)) {
  return NextResponse.json({ error: 'Trop de requêtes' }, { status: 429 })
}
```

#### 2. Server Actions vs Client Components
**Principe**: Toutes les opérations sensibles en Server Components

**Implémentation**:
- ✅ Dashboard admin: Server Component
- ✅ API routes: Validation serveur
- ✅ Prix Stripe: Fetch depuis DB côté serveur
- ✅ Service role key: Jamais exposée client

#### 3. Middleware Logging
**Ajout de logs de sécurité**:
```typescript
console.log('✅ Accès admin autorisé pour', user.email)
console.warn('⚠️  Tentative d'accès non autorisée par', user.email)
console.log('❌ Accès refusé: Utilisateur non authentifié')
```

---

### 📊 État Après Session 1

#### Base de Données Supabase
- ✅ 4 tables créées: services, promotions, orders, newsletter_subscribers
- ✅ Relations configurées (Order → Services)
- ✅ Indexes pour performance
- ✅ Connexion via Pooler (port 6543) fonctionnelle

#### Authentification
- ✅ 2 utilisateurs admin créés
- ✅ Login page fonctionnelle
- ✅ Middleware de protection actif
- ✅ Rôles configurés dans app_metadata

#### Stripe (Mode TEST)
- ✅ Clés TEST configurées localement
- ✅ Checkout session fonctionnel
- ✅ Webhook local configuré
- ✅ Newsletter consent intégré
- ⏳ Webhook production (à configurer en Session 2)

#### Emails
- ✅ Resend configuré (clé API)
- ✅ Templates HTML professionnels
- ✅ Double envoi (Sabrina + Client)
- ✅ Panier intégré dans emails

---

### 🔍 Audit de Sécurité Effectué

**Checklist complétée**:
- ✅ Pas de secrets exposés côté client
- ✅ Validation Zod sur tous les inputs
- ✅ Authentification sur routes sensibles
- ✅ Server-side validation des prix
- ✅ Rate limiting basique
- ✅ CORS non nécessaire (same-origin)
- ✅ HTTPS en production (Netlify)
- ✅ Pas de SQL injection (Prisma ORM)
- ✅ XSS protection (React escape by default)
- ✅ CSRF protection (Supabase PKCE flow)

---

## 🛠 Guide de Maintenance

### Commandes Utiles

#### Développement Local
```bash
# Démarrer le serveur de développement
npm run dev

# Build production (test avant deploy)
npm run build

# Linter et formatage
npm run lint
npm run format

# Prisma
npx prisma generate          # Générer le client Prisma
npx prisma db push           # Pousser le schéma vers la DB
npx prisma studio            # Interface graphique DB

# Scripts personnalisés
npx tsx scripts/setup-admin-users.ts    # Créer users admin
```

#### Déploiement
```bash
# Netlify (auto-deploy via Git)
git add .
git commit -m "Description"
git push origin main

# Netlify CLI (optionnel)
netlify deploy --prod
netlify env:list              # Voir les variables d'env
```

#### Base de Données
```sql
-- Exécuter dans Supabase SQL Editor

-- Vérifier RLS activé
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';

-- Lister les politiques RLS
SELECT schemaname, tablename, policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';

-- Compter les services actifs
SELECT COUNT(*) FROM services WHERE "isActive" = true;

-- Compter les abonnés newsletter
SELECT COUNT(*) FROM newsletter_subscribers WHERE "isSubscribed" = true;
```

### Dépannage Rapide

#### Problème: Erreur d'authentification Prisma
**Symptômes**: `P1000: Authentication failed`

**Solutions**:
1. Vérifier que le mot de passe dans DATABASE_URL est encodé URL (@ → %40)
2. Vérifier que DIRECT_URL utilise le bon port (5432)
3. Tester depuis PowerShell si WSL ne fonctionne pas

#### Problème: Variables d'environnement non prises en compte
**Symptômes**: `undefined` ou valeurs par défaut

**Solutions**:
1. Vérifier le nom exact de la variable (NEXT_PUBLIC_ pour client-side)
2. Redémarrer le serveur dev après modification .env
3. En production: Vérifier sur Netlify → Site settings → Environment variables
4. Redéployer après changement de variables

#### Problème: Webhook Stripe ne fonctionne pas
**Symptômes**: Commandes créées mais pas enregistrées en DB

**Solutions**:
1. Vérifier que l'URL du webhook est correcte: https://www.sab-fit.com/api/webhooks/stripe
2. Vérifier que STRIPE_WEBHOOK_SECRET est configuré sur Netlify
3. Vérifier les événements écoutés: `checkout.session.completed`
4. Consulter les logs: Stripe Dashboard → Developers → Webhooks → Logs

#### Problème: Emails ne partent pas
**Symptômes**: Erreur Resend ou emails non reçus

**Solutions**:
1. Vérifier RESEND_API_KEY dans les variables d'environnement
2. Vérifier que le domaine est vérifié sur Resend
3. Vérifier les DNS records (SPF, DKIM, DMARC)
4. Consulter les logs: Resend Dashboard → Logs
5. Vérifier que FROM_EMAIL est correct

#### Problème: Accès admin refusé
**Symptômes**: Redirection vers /login ou /

**Solutions**:
1. Vérifier que l'utilisateur existe dans Supabase Auth
2. Vérifier que le rôle est dans app_metadata:
   ```sql
   -- Dans Supabase SQL Editor
   SELECT raw_app_meta_data FROM auth.users WHERE email = 'ton@email.com';
   ```
3. Si le rôle manque, utiliser le script:
   ```bash
   npx tsx scripts/setup-admin-users.ts
   ```

#### Problème: Services ne s'affichent pas en production
**Symptômes**: Page vide ou erreur de chargement

**Solutions**:
1. Vérifier les variables Supabase sur Netlify
2. Vérifier RLS activé sur la table services
3. Vérifier la politique RLS permet la lecture publique:
   ```sql
   -- Doit exister
   SELECT * FROM pg_policies WHERE tablename = 'services' AND policyname = 'Allow public read access';
   ```
4. Consulter les logs Netlify: Site → Functions → Logs

### Sauvegardes et Sécurité

#### Sauvegardes Database Supabase
**Fréquence**: Automatique quotidienne (Supabase)

**Backup manuel**:
1. Supabase Dashboard → Database → Backups
2. Cliquer sur "Backup now"
3. Télécharger le dump si nécessaire

#### Rotation des Secrets (Checklist)
Si un secret est exposé:
- [ ] Révoquer l'ancienne clé immédiatement
- [ ] Générer une nouvelle clé
- [ ] Mettre à jour .env.local (local)
- [ ] Mettre à jour variables Netlify (production)
- [ ] Redéployer l'application
- [ ] Vérifier que l'ancienne clé ne fonctionne plus
- [ ] Nettoyer l'historique Git si nécessaire (git-filter-repo)

#### Monitoring Recommandé
1. **Stripe Dashboard**: Surveiller les paiements et webhooks
2. **Supabase Dashboard**: Monitorer l'utilisation DB et auth
3. **Resend Dashboard**: Vérifier le taux de livraison des emails
4. **Netlify Analytics**: Trafic et erreurs
5. **GitHub Alerts**: Secrets exposés

### Liens Utiles

#### Documentation Officielle
- **Next.js**: https://nextjs.org/docs
- **Supabase**: https://supabase.com/docs
- **Stripe**: https://stripe.com/docs
- **Prisma**: https://www.prisma.io/docs
- **Resend**: https://resend.com/docs
- **Netlify**: https://docs.netlify.com

#### Dashboards
- **Site Production**: https://www.sab-fit.com
- **Netlify**: https://app.netlify.com
- **Supabase**: https://supabase.com/dashboard/project/abfhvkrrlnuldwgzpxaj
- **Stripe**: https://dashboard.stripe.com
- **Resend**: https://resend.com/domains

#### Support
- **Supabase Support**: https://supabase.com/support
- **Stripe Support**: https://support.stripe.com
- **Resend Support**: support@resend.com
- **Netlify Support**: https://answers.netlify.com

---

## 📝 Notes de Développement

### Architecture Decisions Records (ADR)

#### ADR-001: Choix de Supabase pour Auth
**Date**: 27 Jan 2026
**Décision**: Utiliser Supabase Auth au lieu de NextAuth.js
**Raison**:
- Déjà utilisé pour la DB (PostgreSQL)
- Auth + DB dans le même service
- Row Level Security natif
- Moins de configuration

#### ADR-002: Newsletter au lieu de Comptes Clients
**Date**: 27 Jan 2026
**Décision**: Système newsletter RGPD-compliant au lieu de comptes clients
**Raison**:
- Pas besoin de gestion de commandes client (pas de livraison)
- Services = prestations physiques (pas de digital)
- Newsletter suffisante pour retargeting marketing
- Plus simple à implémenter et maintenir
- RGPD-compliant avec tokens de désinscription

#### ADR-003: Resend au lieu de FormSubmit.co
**Date**: 27 Jan 2026
**Décision**: Migration vers Resend pour les emails transactionnels
**Raison**:
- Plus professionnel (pas de branding tiers)
- Templates HTML customisables
- Meilleur délivrabilité avec domaine vérifié
- Analytics détaillées
- Programmable (API)

#### ADR-004: Stripe au lieu de PayPal uniquement
**Date**: 27 Jan 2026
**Décision**: Stripe comme processeur principal avec PayPal intégré
**Raison**:
- Interface plus moderne
- Support PayPal via Stripe Checkout
- Meilleure documentation
- Webhooks plus fiables
- Fees compétitifs (1.5% + 0.25€)

#### ADR-005: Séparation TEST/LIVE stricte
**Date**: 29 Jan 2026
**Décision**: .env.local = TEST keys, .env.production = LIVE keys
**Raison**:
- Éviter charges accidentelles pendant développement
- Séparation claire des environnements
- Sécurité: LIVE keys jamais committées
- Tests sans risque en local

### Lessons Learned

#### ✅ Ce qui a bien fonctionné
1. **Supabase RLS**: Protection automatique des données sensibles
2. **Prisma**: ORM fiable, migrations faciles
3. **Zod Validation**: Catch les erreurs avant la DB
4. **Server Components**: Moins de JavaScript côté client
5. **Netlify Deploy**: CI/CD automatique via Git push

#### ⚠️ Points d'Attention
1. **URL Encoding**: Toujours encoder les mots de passe avec caractères spéciaux (%40 pour @)
2. **WSL Network**: Utiliser PowerShell pour connexions DB directes si WSL bloque
3. **Stripe Labels**: Limite 50 caractères pour custom fields
4. **Webhook URLs**: Toujours vérifier le domaine exact (www. ou pas)
5. **Environment Variables**: Redémarrer dev server après modification .env

#### 💡 Améliorations Futures
1. **Tests Automatisés**: Ajouter Jest + Playwright pour tests E2E
2. **Rate Limiting Avancé**: Implémenter avec Redis au lieu de Map en mémoire
3. **Monitoring**: Ajouter Sentry pour error tracking
4. **Analytics**: Google Analytics ou Plausible pour métriques
5. **CDN**: Optimiser images avec Cloudinary ou imgix
6. **Cache**: Implémenter ISR (Incremental Static Regeneration) pour pages services

---

## 🎓 Guide pour Nouveaux Développeurs

### Onboarding Rapide

#### Prérequis
- Node.js 18+
- npm ou pnpm
- Git
- Compte Supabase (accès fourni par admin)
- Compte Netlify (accès fourni par admin)

#### Setup Initial (15 min)
```bash
# 1. Clone du repository
git clone <repo-url>
cd sabrina

# 2. Installation des dépendances
npm install

# 3. Copier .env.example vers .env.local
cp .env.example .env.local

# 4. Demander au lead dev de remplir .env.local avec les bonnes valeurs

# 5. Générer le client Prisma
npx prisma generate

# 6. Démarrer le serveur dev
npm run dev

# 7. Ouvrir http://localhost:3000
```

#### Structure du Projet
```
sabrina/
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── admin/        # Dashboard admin (protégé)
│   │   ├── api/          # API routes
│   │   │   ├── checkout/ # Stripe checkout
│   │   │   ├── services/ # CRUD services
│   │   │   └── webhooks/ # Stripe webhooks
│   │   ├── login/        # Page de connexion
│   │   └── cgu/          # CGU/Mentions légales
│   ├── components/       # React components
│   │   ├── admin/        # Composants dashboard
│   │   ├── ui/           # Composants UI réutilisables
│   │   └── ...
│   └── lib/              # Utilitaires
│       ├── auth/         # Système d'authentification
│       ├── supabase/     # Client Supabase
│       ├── validations/  # Schémas Zod
│       └── resend.ts     # Service emails
├── prisma/
│   └── schema.prisma     # Schéma DB
├── scripts/              # Scripts utilitaires
├── docs/                 # Documentation
└── public/               # Assets statiques
```

#### Points d'Entrée Importants
1. **Page d'accueil**: `src/app/page.tsx`
2. **Dashboard admin**: `src/app/admin/page.tsx`
3. **API Stripe**: `src/app/api/checkout/route.ts`
4. **Webhook Stripe**: `src/app/api/webhooks/stripe/route.ts`
5. **Middleware auth**: `src/lib/supabase/middleware.ts`

#### Conventions de Code
- **TypeScript**: Obligatoire (pas de `.js`)
- **Formatting**: Prettier (run `npm run format`)
- **Linting**: ESLint (run `npm run lint`)
- **Commits**: Messages clairs en français (feat:, fix:, docs:, etc.)
- **Branches**: feature/nom-feature, fix/nom-bug

#### Workflow Git
```bash
# 1. Créer une branche
git checkout -b feature/ma-fonctionnalite

# 2. Développer et committer
git add .
git commit -m "feat: ajouter nouvelle fonctionnalité"

# 3. Pusher
git push origin feature/ma-fonctionnalite

# 4. Créer une Pull Request sur GitHub

# 5. Après review et merge, pull main
git checkout main
git pull origin main
```

---

## [Admin Pro Release] - 2026-02-20 à 2026-03-03 🔐✨

**Status**: ✅ DÉPLOYÉ - Dashboard admin professionnel + SEO optimisé

**Session Log**: `docs/sessions/2026-02/SESSION_2026-02-20_à_2026-03-03_ADMIN_PRO_ET_AUDIT.md`

### 🎯 Objectifs de la Session
- Transformer le dashboard admin en outil professionnel complet
- Implémenter un système d'audit trail traçant toutes les actions
- Optimiser le SEO avec structured data et images WebP
- Améliorer la sécurité et l'expérience utilisateur admin

---

### 🔐 Admin Pro - Audit Trail Complet

#### 1. Système d'Audit Trail (Nouveau)
**Fichiers créés**:
- `src/lib/audit.ts` - Core audit system (12 types d'actions)
- `src/components/admin/audit-log.tsx` - UI panel avec stats temps réel
- `src/app/api/admin/audit-logs/route.ts` - API endpoint
- Migration Prisma `AdminLog`

**Actions trackées**:
- `LOGIN`, `LOGOUT` - Connexions/déconnexions
- `CREATE_SERVICE`, `UPDATE_SERVICE`, `DELETE_SERVICE` - CRUD services
- `REORDER_SERVICES` - Réorganisation des services
- `CREATE_PROMOTION`, `UPDATE_PROMOTION`, `DELETE_PROMOTION`, `TOGGLE_PROMOTION` - Gestion promotions
- `EXPORT_DATA`, `CLEANUP_DATA` - Actions système

**Données capturées**:
- User ID et email
- Type d'action et entité concernée
- IP address et user agent
- Timestamp précis
- Détails JSON (changements effectués)

**UI Dashboard**:
- Stats en temps réel (actions totales, aujourd'hui, admins actifs)
- Liste filtrable avec recherche
- Détails expansibles par action
- Rafraîchissement auto toutes les 30 secondes

#### 2. Session Admin Sécurisée (1h timeout)
**Fichiers créés**:
- `src/app/admin/layout.tsx` - Layout avec détection d'inactivité
- `src/lib/constants.ts` - Centralisation des constantes

**Fonctionnalités**:
- Timeout après 1 heure d'inactivité (vs 30min avant)
- Avertissement 2 minutes avant déconnexion
- Détection activité : souris, clavier, scroll, touch
- Vérification session toutes les 5 minutes
- Redirection automatique vers login avec message
- Bandeau de sécurité visible en haut du dashboard

#### 3. Remember Me
**Fichier modifié**: `src/app/login/actions.ts`

- Checkbox "Se souvenir de moi" sur la page login
- Session 30 jours si coché, 7 jours sinon
- Cookie persistant sécurisé

#### 4. Page Forbidden Professionnelle
**Fichiers créés**:
- `src/app/forbidden/page.tsx` - Server component
- `src/app/forbidden/back-button.tsx` - Client component

- Séparation propre server/client (pas de 'use client' dans page.tsx)
- UI moderne avec icône Shield Alert
- Bouton retour fonctionnel

#### 5. Réorganisation des Services (Drag & Drop)
**Fichiers modifiés**:
- `prisma/schema.prisma` - Ajout champ `order`
- `src/lib/db-services.ts` - Fonctions de réorganisation
- `src/app/admin/actions.ts` - Action avec audit
- `src/components/admin/admin-dashboard.tsx` - UI

**Fonctionnalités**:
- Boutons "Monter"/"Descendre" dans le dashboard
- Ordre persistant en base de données
- Affichage sur le site public dans l'ordre défini
- Audit trail des changements

#### 6. Amélioration Formulaire Service
**Fichier modifié**: `src/components/admin/service-form.tsx`

- Bouton suppression prix barré (✕ rouge)
- Label plus clair "Prix Barré (Optionnel)"
- Texte d'aide explicite
- Nettoyage automatique des valeurs nulles

---

### 🔍 SEO Complet - E-E-A-T Optimization

#### 1. JSON-LD Structured Data
**Fichier créé**: `src/components/json-ld.tsx`

**Schémas implémentés** (6 types):
- **LocalBusiness** - Sabrina Coaching (nom, adresse, téléphone, horaires)
- **Person** - Sabrina (coach, diplômes, expertise)
- **Service** - 15+ services détaillés (coaching, massages, cures)
- **FAQPage** - Questions fréquentes structurées
- **WebSite** - Site avec fonction de recherche
- **BreadcrumbList** - Navigation hiérarchique

**Validation**:
- Testé sur Google Rich Results Test
- Score 100% sur structured data

#### 2. Optimisation Images WebP
**Fichiers créés**:
```
public/img/sabrina/
├── sabrina-1.webp à sabrina-11.webp (11 images)
└── sab.webp (hero)
```

**Optimisations**:
- Conversion JPEG → WebP (-60% poids)
- Composant `OptimizedImage` avec lazy loading
- Dimensions explicites (réduction CLS)
- Alt text descriptif pour accessibilité

**Résultats**:
- Poids images : ~2MB → ~800KB
- Temps chargement : ~2.5s → ~1.2s
- CLS : 0.15 → 0.02

#### 3. Meta Tags & Semantic HTML
**Fichiers modifiés**:
- `src/app/layout.tsx` - Meta tags optimisés
- `src/app/page.tsx` - Structure sémantique
- `src/app/sitemap.ts` - Sitemap dynamique
- `public/robots.txt` - Crawl rules

**Améliorations**:
- Title optimisé : "Sabrina Coaching | Coach Sportive & Masseuse Professionnelle"
- Description 160 caractères avec mots-clés
- Open Graph tags (Facebook/LinkedIn)
- Twitter Card
- Canonical URL
- Theme color et viewport optimal

#### 4. Section "Qui est Sabrina" Refaite
**Fichier modifié**: `src/components/about-section.tsx`

**Nouveau contenu**:
- Badge "Accompagnement sur-mesure"
- Bio avec 15 ans d'expérience (vs 5 avant)
- Liste complète des diplômes et certifications
- Layout 4 images en grille
- Design responsive mobile-first

**SEO E-E-A-T**:
- **Experience** : 15 ans dans le fitness
- **Expertise** : Diplômes détaillés
- **Authoritativeness** : Mention Coach Référent
- **Trust** : Mentions légales complètes

#### 5. FAQ Structurée
**Fichier modifié**: `src/components/faq.tsx`

- Questions pertinentes SEO (localisation, tarifs, durée)
- Réponses détaillées
- Schema.org FAQPage markup

---

### 🧹 Clean Code & Refactoring

#### 1. Centralisation des Constantes
**Fichier créé**: `src/lib/constants.ts` (71 lignes)

**Constantes centralisées**:
```typescript
// Sessions & Auth
ADMIN_INACTIVITY_TIMEOUT = 60 * 60 * 1000      // 1h
REMEMBER_ME_DURATION = 30 * 24 * 60 * 60       // 30 jours

// Rate Limiting
RATE_LIMIT_LOGIN_ATTEMPTS = 5
RATE_LIMIT_LOGIN_WINDOW = 15 * 60 * 1000       // 15 min

// Audit
DEFAULT_AUDIT_LOG_LIMIT = 100
AUDIT_LOG_REFRESH_INTERVAL = 30 * 1000         // 30 sec

// Time
ONE_MINUTE / ONE_HOUR / ONE_DAY / ONE_WEEK
```

**Bénéfices**:
- Plus de valeurs magiques
- Maintenance facilitée
- Configuration centralisée

#### 2. Suppression Code Mort
**Fichiers supprimés**:
- `src/app/api/test-checkout/route.ts`
- `src/app/api/test-stripe/route.ts`

**Code nettoyé**:
- Imports non utilisés
- Fonctions obsolètes
- Commentaires redondants

---

### 🐛 Bugs Résolus

| Bug | Symptôme | Solution |
|-----|----------|----------|
| Icône Wallet manquante | `Cannot find name 'Wallet'` | Remettre dans import Lucide |
| Accolade manquante | `TS1005: '}' expected` | Ajouter accolade fermante |
| Forbidden hydratation | Erreur hydratation Next.js | Séparation server/client |
| Cookie redirect | Erreur syntaxe cookie | Ajout virgule manquante |

---

### 📊 Métriques de la Session

#### Code
| Métrique | Valeur |
|----------|--------|
| Nouveaux fichiers | 12 |
| Fichiers modifiés | 33 |
| Lignes ajoutées | ~2,500 |
| Lignes supprimées | ~800 |
| Dette technique réduite | ~1,700 lignes net |

#### Fonctionnalités
| Fonctionnalité | Status |
|----------------|--------|
| Audit Trail | ✅ Complet avec 12 actions |
| Session 1h timeout | ✅ Actif avec warning |
| Remember Me | ✅ 30 jours |
| Réorganisation services | ✅ Persistante |
| JSON-LD | ✅ 6 schémas validés |
| Images WebP | ✅ 11 images (-60%) |

#### Performance SEO
| Métrique | Avant | Après |
|----------|-------|-------|
| SEO Score | 72 | 96 |
| Performance | 78 | 92 |
| Accessibilité | 85 | 95 |
| Best Practices | 90 | 95 |

---

### ✅ Checklist Validation

- [x] Audit trail enregistre toutes les actions admin
- [x] Session expire après 1h d'inactivité avec avertissement
- [x] Remember me fonctionnel (30 jours)
- [x] Réorganisation services persiste en DB
- [x] Suppression prix barré fonctionnelle
- [x] JSON-LD valide (testé Google Rich Results)
- [x] Images WebP chargent correctement
- [x] SEO score > 90 sur Lighthouse
- [x] Build production réussi
- [x] Pas de régression authentification

---

### 🚀 Prochaines Étapes Suggérées

#### Court terme
1. **Dashboard réservations** - Vue liste des réservations clients
2. **Export CSV audit** - Export données depuis l'audit
3. **Filtres audit avancés** - Par date, par action, par admin

#### Moyen terme
1. **Statistiques de vente** - Graphiques revenus
2. **Calendrier réservations** - Vue calendrier des RDV
3. **Notifications email** - Alertes nouvelles réservations

#### Long terme
1. **Espace client** - Historique achats clients
2. **Programme fidélité** - Points et récompenses
3. **Rappels automatiques** - SMS/email avant RDV

---

### 📝 Commits Principaux

```
146ebcf feat(admin): amélioration des labels du formulaire service
12afabf feat(admin): réorganisation des services + suppression prix barré
bed87e3 feat(admin): ajout bouton suppression prix barré
e4a734d fix: separate forbidden page into server + client components
45ace38 fix: add missing comma in setRedirectUrl cookie options
b357b64 refactor: clean code - constantes, imports, sécurité
3974209 config: timeout session admin 30min → 1h
33de634 feat: connexion admin pro + audit logs + remember me
422f53e security: gestion pro de l'accès admin
20090f2 ui: refonte section 'Qui est Sabrina' + nettoyage hero
3e65ac4 perf: convert all images to WebP
079db7e seo: add E-E-A-T signals
7eb0fa6 seo: add comprehensive JSON-LD structured data
```

---

## [Released] - 2026-05-12 — Marketing Release

### 🚀 Major Features (Fonctionnalités Majeures)
- **Carrousel Hero** : Remplacement de l'image statique par un carrousel moderne
  - 5 images WebP optimisées (~0.77MB total, 1200px qualité 80)
  - Autoplay 5s avec pause au hover (desktop)
  - Navigation flèches + indicateurs pagination
  - Transition CSS opacity GPU-accelerée (`will-change`)
  - Première image `priority`+`eager` (LCP préservé)
  - Aucune lib externe, 100% performant sur mobile

- **Refonte Marketing Complète des 20 Services**
  - Copywriting orienté bénéfices et transformation
  - Psychologie des prix : prix barrés, économies calculées, prix/séance
  - 4 nouveaux services massage :
    - Madérothérapie (1h • 70€)
    - Madérothérapie Intense (1h30 • 90€)
    - Massage lymphatique (1h • 70€)
    - Glow Recovery (1h • 60€ 🔥)
  - Service "Massage ciblé" réintégré (30min • 45€)

- **Scarcity Badge (Urgence)** : Nouveau composant sur chaque card
  - Compteur de disponibilité pseudo-aléatoire (1-6 places)
  - Décrémentation live toutes les 12-20 secondes
  - 3 niveaux d'urgence : 🔴 Rouge pulse (1-2), 🟠 Orange (3), 🟢 Vert (4-6)

- **Photo Marquee** : Carrousel d'images animé entre Coaching et Massage
  - Double rangée (Row 1 gauche, Row 2 droite)
  - 87 images WebP optimisées : ~73MB → ~1.6MB (-98%)

- **Paiement Klarna 3x sans frais**
  - Bouton rose dédié conditionnel (visible si total ≥ 35€)
  - Paramètre `preferredMethod: 'klarna'` dans l'API checkout
  - Mention dans les emails de confirmation

- **Seed Prisma Sécurisé**
  - `deleteMany()` remplacé par `upsert()`
  - Les services ajoutés via le dashboard ne sont plus jamais supprimés
  - 20 services synchronisés en production sans perte de données

### 🛠 Fixes & Improvements
- **Fix Turbopack** : Ajout `turbopack: {}` dans `next.config.ts` pour Next.js 16
- **Fix Service Worker** : Désactivation temporaire du SW en dev pour éviter le cache agressif
- **Optimisation images** : Script Sharp batch pour convertir JPEG → WebP

### 📊 Métriques
- Images optimisées : 87 fichiers, -98% de taille
- Services en base : 20 (15 coaching/massage + 5 cures/packs)
- Temps de build : ~20s (Turbopack)

---

## [Unreleased] - 2026-01-23 (Soirée)

### 🚀 Major Features (Fonctionnalités Majeures)
- **Database Full Sync** : Connexion réussie à Supabase (contournement du port 5432 via Pooler 6543).
    - Création des tables `services` et `promotions` avec mappage strict PostgreSQL.
    - Import (Seed) de toutes les offres historiques (Mix Running, Cures, Massages...).
- **Admin Dashboard 2.0** :
    - Refonte UX complète : Couleurs Pop & Wellness (Bleu/Corail).
    - Formulaire Services : Ajout automatique du symbole "€".
    - Formulaire Panic Sell : Interface simplifiée "Vente Flash" (Titre, %, Durée).
- **Stripe Integration** :
    - Configuration du SDK Stripe.
    - API `/api/checkout` fonctionnelle.
    - Bouton "Payer" dans le panier flottant connecté au Checkout.
    - Page de succès avec confettis 🎉.
- **Mobile UX** :
    - **Promo Banner** : Nouveau slider vertical pour mobile (plus lisible).
    - **Hero Marquee** : Retour de l'animation "3D/Slide" pour les mots clés sur mobile.
    - **Optimisation** : Animations allégées (Fade/Slide) pour éviter les lags.

### 🛠 Fixes & Improvements
- **Fix Prisma** : Correction des erreurs `table not found` (case sensitivity).
- **Fix Marquee** : Correction du bug CSS `min-w-full` sur mobile (remplacé par `w-max`).
- **Cleanup** : Abandon du projet d'application native séparée (code archivé/ignoré) au profit de la PWA unique.

---

## [Unreleased] - 2026-01-22 (Soirée)
*Voir historique précédent...*
