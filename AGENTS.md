# AGENTS.md — Sab-Fit (sab-fit.com)

Règles du projet. **À lire avant toute action.** Ces règles s'appliquent à tous les agents, à chaque session, y compris après un redémarrage complet.

---

## ⛔ RÈGLES STRICTES — PRODUCTION

Le site est **EN LIGNE** sur https://www.sab-fit.com (Netlify). La boutique (réservations, paiements Stripe, emails Resend) est **active** avec de vrais clients.

### 1. Git : AUCUN commit ni push sans autorisation explicite

- ❌ **Interdit sans autorisation explicite dans la conversation en cours** : `git commit`, `git push`, `git push --force`, `git reset --hard`, `git rebase`.
- ✅ **Autorisé sans demander** : modifications de fichiers en local, création de branches locales, build local, tests locaux.
- 🚨 **RÈGLE PERMANENTE (demandée par l'utilisateur le 2026-12-14) : COMMIT LOCAL UNIQUEMENT, JAMAIS DE PUSH / DÉPLOIEMENT SANS DEMANDE EXPLICITE.**
  - `git commit` peut être autorisé au fil de la conversation.
  - `git push` (vers `main` ou toute branche) = **déclenche un déploiement Netlify qui consomme les crédits/crédits gratuits de l'utilisateur** → **INTERDIT** sauf demande explicite et écrite de l'utilisateur dans la conversation en cours ("push", "deploy", "déploie"). Ne jamais déduire l'autorisation de push d'une validation de code ou d'un « ok ».
  - Cette règle s'applique à toutes les sessions, y compris après redémarrage complet.
- Les chantiers importants se font sur une **branche dédiée**, jamais directement sur `main`.
- Avant tout push autorisé : `npm run build` doit passer sans erreur.
- Ne jamais réécrire l'historique sans demande explicite (le repo contient l'historique de production).
- En phase de test local : travailler sur le dev server, ne rien committer tant que l'utilisateur n'a pas validé.

### 2. Base de données de production (Supabase)

- ❌ **Interdit** sans autorisation explicite : `prisma db push`, `prisma migrate deploy/reset`, tout script SQL contre la prod (`scripts/*.sql`, `scripts/sync-sabrina-db.ts`), toute modification/insertion/suppression de données de production.
- Toute évolution de schéma se prépare en local, puis attend le feu vert de l'utilisateur pour l'application.

### 3. Secrets & credentials

- ❌ Ne jamais lire, modifier ou committer `.env`, `.env.local`, `.env.production` (le runtime s'en charge).
- ❌ Ne jamais committer de secret (clés Stripe/Resend/Supabase, mots de passe). **GitHub Push Protection bloque les pushes** contenant des secrets.
- Les mots de passe admin sont fournis via variables d'environnement uniquement (`ADMIN_SABRINA_PASSWORD`, `ADMIN_JOHAN_PASSWORD`).

### 4. Ne pas casser l'existant

- Le **flux de paiement actuel** (panier → formulaire → Stripe → webhook → emails) doit rester fonctionnel à chaque commit.
- Le **style visuel validé** (Excalidraw pastel, palette pastel, Comic Neue) est une contrainte de design à respecter.
- Toute modification du tunnel de vente ou du webhook Stripe exige une re-vérification manuelle du flux complet.

---

## 📋 Contexte du projet

- **Site** : https://www.sab-fit.com — coaching sportif & massages bien-être dans le Var (83).
- **Stack** : Next.js 16 (App Router), TypeScript strict, Tailwind CSS 4, framer-motion, Prisma 5, Supabase (PostgreSQL + Auth + RLS), Stripe Checkout + webhooks, Resend (emails), Netlify, PWA (next-pwa).
- **Repo** : `git@github-b2big:B2Big/sabrina_website.git` — config git locale : user `B2Big`.
- **Docs de contexte** : `docs/PROJECT_CONTEXT.md`, `docs/CHANGELOG.md`, `docs/sessions/**/*.md` (à mettre à jour en fin de session).
- **Roadmap en cours** : système de réservation par créneaux (booking) — voir `docs/sessions/2026-09/SESSION_2026-09-05.md`. Travail prévu sur branche `feature/booking`.
- **Build** : `npm run build` (webpack). Le lint est actuellement cassé (eslint 10 vs eslint-config-next).
- **Migrations** : l'historique utilise `prisma db push` (une ancienne migration `init` est corrompue — ne pas tenter de la réparer sans accord).

---

## ✅ Récap rapide pour chaque session

1. Le site est en production → **aucun commit ni push sans autorisation explicite de l'utilisateur**.
2. Modifications locales OK, branches locales OK, build local OK, dev server OK.
3. Base de prod, secrets et migrations : touche à rien sans feu vert.
4. Mets à jour `docs/sessions/` en fin de session.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
