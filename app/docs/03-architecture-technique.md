# 03 — Architecture technique

## 1. Pile

Next.js 16.4.6 (App Router, `cacheComponents`, `partialPrefetching`) · React 19.3 · TypeScript strict · Tailwind CSS 4 · PostgreSQL (Neon) + Drizzle ORM · Nodemailer · Argon2id (`@node-rs/argon2`) · zod. Aucune bibliothèque d'interface, d'icônes ou d'animation.

## 2. Routes

| Route | Rendu | Rôle |
|---|---|---|
| `/` | statique (cache) | Accueil + ouverture animée |
| `/invitation` | statique | Enveloppe, demande par email |
| `/presence` | partiel | Confirmation (cookie invité) |
| `/programme`, `/couleurs`, `/galerie`, `/lieu`, `/contact`, `/confidentialite` | statique | Contenu |
| `/plan-de-table` | partiel | Plan interactif |
| `/r/[token]` | dynamique | Lien personnel → cookie → `/presence` |
| `/affiche`, `/affiche/partage` | statique, non indexé | Sources de l'affiche et de la miniature |
| `/admin/*` | partiel, protégé | Back-office |
| `/api/invitation/pdf` | dynamique | PDF contrôlé et compté |
| `/api/admin/export`, `/api/admin/affiche` | dynamique, protégé | CSV, fichiers de l'affiche |
| `/media/[id]` | dynamique, cache immuable | Photos téléversées |

## 3. Organisation

```
app/            pages, routes, actions serveur (actions.ts à côté de la page)
components/     brand/ (logo, ornements) · poster/ · site/ · admin/
lib/
  content/      valeurs par défaut, palette
  server/       accès aux données et logique métier (import "server-only")
  validation/   schémas zod
db/             schema.ts, migrations/, options de connexion
scripts/        migrate, seed, admin-create, images, render-poster, brand-book, db-local, test
tests/          unit/, integration/, e2e/, stubs/
private/        PDF et images de l'affiche (jamais servis publiquement)
proxy.ts        redirection optimiste de /admin
```

Séparation : interface → actions serveur (validation, contrôle d'accès) → `lib/server` → base.

## 4. Cache

Les contenus publics sont lus par des fonctions `'use cache'` (`lib/server/content.ts`) avec les étiquettes `event-settings`, `program`, `photos`. Chaque modification administrateur appelle `updateTag()` : le site est mis à jour immédiatement, sans redéploiement.

Les données propres à une personne (réponse, places) sont lues à chaque requête, sous `<Suspense>`.

## 5. Base de données

| Table | Contenu | Garanties |
|---|---|---|
| `guests` | email, nom, accompagnants max., demandes | email unique |
| `access_tokens` | empreinte SHA-256 du lien personnel | jeton jamais stocké en clair |
| `rsvps` | présent/absent, accompagnants, message | 1 par invité ; absent ⇒ 0 accompagnant |
| `email_messages` | file d'envoi et résultat SMTP | historique complet |
| `downloads` | un enregistrement par téléchargement | sans IP |
| `event_settings` | informations du mariage (JSON validé) | ligne unique |
| `program_items`, `photos`, `media` | contenus | |
| `venue_tables`, `seats`, `seat_assignments` | salle | `seat_id` unique et `(guest, slot)` unique |
| `admins`, `admin_sessions` | comptes et sessions | hash Argon2id, sessions révocables |
| `audit_log`, `rate_limits` | traçabilité, anti-abus | |

Schéma : `db/schema.ts`. Migrations : `db/migrations/` (`npm run db:generate` puis `npm run db:migrate`).

## 6. Flux principaux

### Demande d'invitation
formulaire → `requestInvitationAction` (zod, champ piège, délai) → `requestInvitation` (limites par IP et email, enregistrement, anti-doublon 5 min) → jeton personnel → file d'emails → SMTP (3 tentatives pour les erreurs temporaires) → statut réel affiché.

### Réponse
lien email `/r/{jeton}` → cookie HttpOnly → `/presence` → `submitRsvp` (transaction avec verrou de ligne, libération des places devenues inutiles) → email de confirmation.

Ouvrir le lien n'enregistre rien : un antivirus qui suit les liens ne peut pas confirmer à la place de quelqu'un.

### Réservation de places
transaction : suppression des anciennes places puis insertion des nouvelles. Un conflit de contrainte unique annule tout ; l'ancienne sélection est conservée.

## 7. Affiche et PDF

`components/poster/poster.tsx` est la **source unique** : affiché sur le site et capturé par Playwright (`npm run poster:render`). `private/invitation.json` mémorise une empreinte des informations imprimées ; le tableau de bord alerte lorsqu'elles changent.

Les fichiers de `private/` sont **versionnés** : ils sont nécessaires au déploiement (le serveur n'embarque pas de navigateur).

## 8. Erreurs : capture et présentation

### Ce que voit le visiteur
Un écran unique (`components/errors/error-screen.tsx`) avec retour à l'accueil après **5 secondes** (chargement complet), annulable, en pause hors ligne, et suspendu après deux retours en une minute (évite les boucles).

| Situation | Fichier | Écran |
|---|---|---|
| Adresse inconnue, `notFound()` | `app/not-found.tsx` | 404 |
| Erreur de page ou de données (serveur ou navigateur) | `app/error.tsx` | 500, affichage, réseau ou mise à jour |
| Panne de la mise en page racine | `app/global-error.tsx` | idem |
| Route technique ouverte dans le navigateur (401, 404, 429, 500, 503) | `lib/server/http-error.ts` → `/erreur?code=…` | selon le code |
| Perte de connexion pendant la visite | `components/errors/offline-notice.tsx` | bandeau, sans redirection |

### Ce qui est enregistré (table `error_events`, rubrique **Erreurs** de l'administration)
| Origine | Mécanisme |
|---|---|
| Rendu serveur, actions, proxy | `instrumentation.ts` (`onRequestError`) |
| Routes API et liens | `safeRoute` |
| Écrans d'erreur côté navigateur | `boundary-screen.tsx` |
| Exceptions JavaScript, promesses rejetées, images ou scripts absents, violations CSP | `instrumentation-client.ts` → `POST /api/errors` |

Les erreurs identiques sont regroupées et comptées (300 au maximum). Emails, jetons, secrets, paramètres SQL et paramètres d'URL sont masqués. Les erreurs non fatales sont enregistrées sans interrompre le visiteur.

### Hors de portée
Panne totale de l'hébergeur ou du DNS, erreurs affichées par la plateforme avant que l'application ne réponde (dépassement de délai, requête trop volumineuse), navigateur sans JavaScript pour la redirection automatique. Si la base est elle-même en panne, l'erreur n'est tracée que dans les journaux du serveur. **Aucune alerte n'est envoyée** : consulter la rubrique Erreurs.

## 9. Choix notables

| Choix | Raison |
|---|---|
| `embedded-postgres` en local (au lieu de PGlite) | PGlite n'a qu'une session : les connexions parallèles du build se corrompaient |
| Lanceur de tests natif de Node (au lieu de Vitest) | Windows (contrôle d'application) bloque le binaire natif de Vitest sur la machine de développement |
| Photos téléversées stockées en base | Le disque de l'hébergement est éphémère |
| Boutons monter/descendre pour réordonner | Accessibles au clavier et au tactile, sans dépendance |
| Animations en CSS | La page reste utilisable si JavaScript échoue |
