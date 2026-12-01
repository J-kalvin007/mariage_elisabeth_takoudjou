# 01 — Plan d'action validé

> **Projet** : site événementiel du mariage religieux d'Élisabeth & Habib
> **Statut** : plan validé par le propriétaire le 30 novembre 2026
> **Détails d’origine** : les écarts constatés à la réalisation figurent au journal (section 12) et dans [09-bilan.md](09-bilan.md).
> **Document de référence** — toute évolution majeure de périmètre doit être consignée ici (section 12, « Journal des décisions »).

---

## Sommaire

1. [Audit initial du projet](#1-audit-initial-du-projet)
2. [Audit des ressources graphiques](#2-audit-des-ressources-graphiques)
3. [Divergences relevées et arbitrages retenus](#3-divergences-relevées-et-arbitrages-retenus)
4. [Direction artistique « La Mandorle »](#4-direction-artistique--la-mandorle-)
5. [Expériences animées](#5-expériences-animées)
6. [Architecture fonctionnelle et technique](#6-architecture-fonctionnelle-et-technique)
7. [Base de données](#7-base-de-données)
8. [Parcours invité, emails et PDF](#8-parcours-invité-emails-et-pdf)
9. [Back-office et sécurité](#9-back-office-et-sécurité)
10. [Performance, accessibilité, confidentialité](#10-performance-accessibilité-confidentialité)
11. [Ordre de réalisation](#11-ordre-de-réalisation)
12. [Journal des décisions](#12-journal-des-décisions)
13. [Risques et mesures](#13-risques-et-mesures)

---

## 1. Audit initial du projet

État constaté le 30/11/2026, avant toute intervention : starter `create-next-app` sans logique métier.

| Élément | Constat |
|---|---|
| Framework | **Next.js 16.4.6**, App Router. `middleware` renommé `proxy.ts` ; `params` asynchrones. |
| React | 19.3.0 |
| Langage | TypeScript 5, `strict`, alias `@/*` → racine (pas de `src/`). |
| Styles | **Tailwind CSS 4.3.3** chargé via `@tailwindcss/turbopack` (règle `turbopack.rules` dans `next.config.ts`). |
| Configuration | `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` — **conservés**. |
| Lint | ESLint 9 (flat config, `core-web-vitals` + `typescript`). |
| Polices | Geist (boilerplate) ; `app/fonts/` contient Poppins (OFL), DM Sans, Outfit. |
| Tests / backend | Aucun. |

**Conséquence de `cacheComponents`** : toute lecture liée à la requête (cookies, session, données fraîches) doit être placée sous `<Suspense>` ; les contenus publics sont mis en cache via `'use cache'` + `cacheTag()` et invalidés par `updateTag()` après chaque modification administrateur.

## 2. Audit des ressources graphiques

| Fichier | Nature | Utilisation |
|---|---|---|
| `assets/images/image_mariage_01.jpeg` | Affiche générée par IA (1024×1280) | Source d'informations uniquement. La photo intégrée est une version retouchée de la photo 03 → **non réutilisée**. |
| `assets/images/image_mariage_02.jpeg` | Programme généré par IA | Données du programme (civil, coutumier, religieux) saisies comme valeurs initiales modifiables. |
| `assets/images/image_mariage_03.jpeg` | Photo réelle, couple côte à côte, mains formant un cœur | **Animation d'ouverture** + galerie. |
| `assets/images/image_mariage_04.jpeg` | Photo réelle noir & blanc | Dédicace (page contact) + galerie. |
| `assets/images/image_mariage_05.jpeg` | Photo réelle, tenue de soirée noire | **Photo principale** : affiche, hero, Open Graph. |
| `assets/images/image_mariage_06.jpeg` | Planche d'ambiance d'un tiers (« Francisca's Bridal ») | **Référence chromatique uniquement — jamais publiée.** |
| `assets/Charte graphique Myriade.html` | Charte de référence (10 pages) | Méthode de structuration reprise ; aucun élément visuel repris. |
| `assets/images/prompt_creation_site_mariage_elisabeth.md` | Cahier des charges (fichier Word renommé en `.md`) | Spécification de référence. |

**Limite** : les photos font ~1 000 px de côté. Suffisant pour le web et WhatsApp ; insuffisant pour une impression A4 à 300 dpi (≈ 2 480 × 3 508 px). Les originaux HD remplaceront les fichiers actuels sans modification de code (voir `05-guide-contenus.md`).

### Méthode retenue de la charte Myriade

Couverture → Esprit de marque → Logo (symbole, filet, logotype, zone de protection, tailles minimales) → Variantes (ordre de priorité) → Règles d'usage (fonds autorisés, interdits) → Couleurs (HEX/RVB/CMJN, proportions, lisibilité) → Typographie (hiérarchie, interlignage, police de remplacement) → Icône & motif → Applications → Annexe.

## 3. Divergences relevées et arbitrages retenus

Le propriétaire a demandé de retenir **les valeurs les plus probables**, qu'il corrigera lui-même si nécessaire. Toutes sont centralisées et modifiables depuis l'administration (**Événement**) ou `lib/content/defaults.ts`.

| Réf. | Divergence | Valeur retenue | Justification |
|---|---|---|---|
| D1 | 19 novembre (descriptif) / 19 décembre (affiche) | **Samedi 19 décembre 2026, 10 h 00** (heure de Lomé, UTC+0) | Concordance de l'affiche et du programme ; le 19/11/2026 est déjà passé. |
| D2 | « Koku » / « Koko Habib » | **Habib KOKO** (prénom Habib, famille KOKO) ; appellation « Élisabeth & Habib » ; monogramme **E·H** | Les familles sont « KOKO et TAKOUDJOU » : KOKO est le nom de famille. |
| D3 | Élisabeth / Elisabeth | **Élisabeth** (accentuée) | Orthographe du propriétaire, frère de la mariée. |
| D4 | Intitulé de l'église | **Église Rencontre Prophétique Internationale** — « Dans le von de la station April, au carrefour Limousine d'Avédji », Lomé | Intitulé complet de l'affiche. Coordonnées GPS : non fournies → lien de recherche cartographique. |
| D5 | Civil et coutumier | Publiés dans le programme | Figurent sur le programme officiel diffusé. |
| D6 | Salle de réception | **Inconnue** → plan d'exemple (8 tables rondes × 8 places) marqué comme tel | Entièrement reconfigurable dans l'administration. |

Autres paramètres : accès **ouvert** (toute personne disposant du lien) ; plan de table en **choix libre** pour les invités ayant confirmé (mode « consultation » activable) ; **2 accompagnants** maximum par défaut ; **pas de date limite** de réponse.

## 4. Direction artistique « La Mandorle »

La **mandorle** (vesica) est l'intersection de deux cercles égaux : figure millénaire de l'iconographie chrétienne, elle représente deux vies distinctes qui créent ensemble un espace commun et sacré. Elle évoque aussi l'arche d'une église. Elle remplace les clichés (alliances, colombes, cœurs dessinés).

Détails complets : **`02-charte-graphique.md`** et la charte visuelle `app/docs/charte/charte-graphique.html`.

- **Typographie** : Poppins exclusivement (300, 400, 500, 600 + 300 italique), auto-hébergée via `next/font/local`.
- **Palette** : Nuit de Lomé `#121B33`, Bleu cérémonie `#24355F`, Ivoire `#F6F1E7`, Porcelaine `#FCFAF5`, Champagne `#D4BC8E`, Laiton `#80612C`, Rose poudré `#E8CBC2`, Pierre `#5E5A54`.
- **Interdits** : dégradés métallisés, halos, ombres dorées, verre dépoli, bordures dorées répétées, animations permanentes.

## 5. Expériences animées

**Ouverture** (page d'accueil, première visite de la session, ≈ 3 s) : la photo 03 est scindée verticalement ; les deux moitiés (lui / elle) entrent en noir & blanc depuis les bords, se rejoignent — **leurs propres mains reforment le cœur** —, la couleur revient par fondu enchaîné, un rameau se trace, la mandorle du logo se dessine. Bouton « Passer » visible immédiatement, touche Échap, contenu rendu en dessous (aucun blocage), variante statique sous `prefers-reduced-motion`. CSS + Web Animations API, propriétés `transform`/`opacity` uniquement.

**Enveloppe** (page invitation) : SVG/CSS, rabat en pointe (mandorle), ouverture au clic / toucher / Entrée / Espace, rotation `rotateX` du rabat, sortie de la carte, ≈ 1,4 s. Variante sans mouvement.

## 6. Architecture fonctionnelle et technique

```
app/
  (site)/                     Site public (layout : en-tête, navigation, pied de page)
    page.tsx                  Accueil
    invitation/               Enveloppe + demande d'invitation
    presence/                 Confirmation de présence (session invité)
    programme/  couleurs/  galerie/  lieu/  plan-de-table/  contact/  confidentialite/
  r/[token]/route.ts          Lien personnel → cookie invité → /presence
  affiche/                    Affiche officielle (source unique PNG/PDF, non indexée)
  admin/                      Back-office (login + espace protégé)
  api/invitation/pdf/         Téléchargement contrôlé
  api/admin/export/           Export CSV
  docs/                       Documentation du projet (aucune route)
components/                   brand/  site/  admin/  ui/
lib/
  content/                    Valeurs par défaut et types de l'événement
  server/                     db, auth, email, tokens, rate-limit, audit, dal (server-only)
  validation/                 Schémas zod partagés
db/                           schema.ts + migrations/
scripts/                      admin-create, render-poster, images, seed
public/                       brand/, photos/ (dérivés optimisés)
private/                      invitation.pdf (servi uniquement par route contrôlée)
```

Séparation stricte : interface (`app/`, `components/`) / logique métier (`lib/server/*`, actions serveur) / accès aux données (`lib/server/dal`).

### Dépendances

| Paquet | Rôle |
|---|---|
| `drizzle-orm`, `postgres` | ORM typé + pilote PostgreSQL (Neon) |
| `zod` | Validation partagée client/serveur |
| `nodemailer` | Envoi SMTP |
| `@node-rs/argon2` | Hachage Argon2id des mots de passe |
| `server-only` | Interdit l'import de modules serveur côté client |
| `drizzle-kit` (dev) | Migrations |
| `@playwright/test` (dev) | Rendu de l'affiche (PNG/PDF) + tests E2E |
| `embedded-postgres` (dev) | Base PostgreSQL locale sans installation |
| `tsx` (dev) | Exécution des scripts TypeScript |
| `@types/node` passé en `^24` | Aligné sur Node 24 (exigé par Vitest 5) |

Aucune bibliothèque d'interface, d'icônes ou d'animation.

## 7. Base de données

**PostgreSQL managé (Neon) + Drizzle ORM** ; hébergement **Vercel**. En local : PostgreSQL embarqué (`npm run db:local`).

| Critère | MySQL | SQLite | **PostgreSQL (Neon)** | Supabase |
|---|---|---|---|---|
| Déploiement Vercel | Serveur externe | Impossible (disque éphémère) | **Natif, une variable** | Simple |
| Coût | Payant | 0 | **Gratuit (volume du projet)** | Gratuit (mise en veille) |
| Sauvegarde | Manuelle | Copie de fichier | **PITR + branches + pg_dump** | Bonne |
| Concurrence (places) | Bonne | Moyenne | **Excellente** | Excellente |

Tables : `guests`, `access_tokens`, `rsvps`, `email_messages`, `downloads`, `event_settings`, `program_items`, `photos`, `venue_tables`, `seats`, `seat_assignments`, `admins`, `admin_sessions`, `audit_log`, `rate_limits`. Détails : **`03-architecture-technique.md`**.

## 8. Parcours invité, emails et PDF

Quatre actions **strictement distinctes** :

1. **Recevoir l'invitation** — email validé (client + serveur), champ piège, délai minimal, limitation de fréquence ; envoi SMTP avec PDF en pièce jointe et **lien personnel** de confirmation. Réponse identique que l'adresse soit connue ou non (anti-énumération). « Envoyé » affiché **uniquement** si le serveur SMTP a accepté le message.
2. **Télécharger** — route contrôlée, compteur de téléchargements, **aucun effet sur la présence**.
3. **Confirmer sa présence** — uniquement via le lien personnel (preuve de possession de l'adresse) ; nombre d'accompagnants plafonné ; modifiable.
4. **Signaler son absence** — même mécanisme ; email de confirmation dédié.

**PDF** : l'affiche est un composant unique (`app/affiche`) rendu par Playwright en PNG 1080×1350, PNG 1080×1920 et PDF A5 vectoriel (fond perdu 3 mm, Poppins intégrée). Le PDF est identique au visuel du site, par construction.

## 9. Back-office et sécurité

Aucune inscription publique. Premier compte créé en ligne de commande (`npm run admin:create`), mot de passe saisi au terminal et stocké en **Argon2id**. Sessions en base (jeton 256 bits haché), cookie `HttpOnly` + `Secure` + `SameSite=Strict`, expiration glissante 8 h / absolue 7 jours, limitation et verrouillage des tentatives, contrôle d'accès dans chaque page et action (DAL), journal d'audit, en-têtes de sécurité. Détails : **`06-securite.md`**.

## 10. Performance, accessibilité, confidentialité

- Objectifs mobiles : LCP < 2,5 s ; CLS < 0,05 ; INP < 200 ms.
- Composants serveur par défaut ; îlots clients limités (intro, enveloppe, galerie, plan, formulaires).
- `next/image` (AVIF/WebP), 4 graisses Poppins, aucune bibliothèque d'animation.
- WCAG AA : contrastes vérifiés, navigation clavier, focus visible, `prefers-reduced-motion`, liste alternative au plan de table.
- Collecte minimale, aucune IP en clair, suppression sur demande, page `/confidentialite`.

## 11. Ordre de réalisation

| Lot | Contenu | Priorité |
|---|---|---|
| **A** | Identité (logo, tokens, Poppins) · affiche + PDF · socle backend (schéma, DAL, SMTP) · accueil, invitation, présence, lieu, confidentialité, Open Graph · admin minimal · documentation de déploiement | Diffusion des invitations |
| **B** | Animation d'ouverture · programme · couleurs · galerie · contact & dédicace · gestion des contenus | Expérience complète |
| **C** | Plan de table interactif + gestion des tables | Immersion |
| **D** | Charte documentée · tests · optimisation · documentation finale | Livraison |

## 12. Journal des décisions

| Date | Décision | Origine |
|---|---|---|
| 30/11/2026 | Plan validé dans son ensemble | Propriétaire |
| 30/11/2026 | Valeurs probables retenues pour D1–D6 (section 3) | Propriétaire |
| 30/11/2026 | Hébergement Vercel + base Neon PostgreSQL | Propriétaire |
| 30/11/2026 | Accès ouvert à toute personne disposant du lien | Propriétaire |
| 30/11/2026 | Plan de table : choix libre par défaut, ajustable | Délégué |
| 30/11/2026 | SMTP : système générique configurable, paramètres fournis par le propriétaire | Propriétaire |
| 30/11/2026 | Pas de date limite de réponse | Propriétaire |
| 30/11/2026 | Photos actuelles utilisées, remplaçables ultérieurement | Propriétaire |
| 30/11/2026 | Nettoyage du starter autorisé (Geist, page d'exemple, SVG, DM Sans, Outfit) | Propriétaire |
| 30/11/2026 | Documentation regroupée dans `app/docs/` | Propriétaire |
| 30/11/2026 | `@types/node` passé de `^20` à `^24` (prérequis Vitest 5, cohérent avec Node 24) | Technique |
| 01/12/2026 | PostgreSQL embarqué remplace PGlite en local | Technique |
| 01/12/2026 | Lanceur de tests de Node remplace Vitest (contrôle d’application Windows) | Technique |
| 01/12/2026 | Photos téléversées depuis l’administration, stockées en base (table `media`) | Technique |
| 01/12/2026 | Laiton ajusté de `#8A6A32` à `#80612C` (contraste) | Design |
| 01/12/2026 | PDF au format 4:5 (8 × 10 in), identique à l’affiche | Design |
| 01/12/2026 | Lots A à D réalisés et testés en local ; mise en ligne à faire ([bilan](09-bilan.md)) | Suivi |

## 13. Risques et mesures

| Risque | Mesure |
|---|---|
| Délai court (cérémonie le 19/12/2026) | Lots déployables indépendamment, lot A prioritaire |
| Photos basse résolution | Remplacement par les originaux sans modification de code |
| Délivrabilité des emails | Nom de domaine + SPF/DKIM/DMARC ; fournisseur SMTP transactionnel (ex. Brevo) |
| Informations non confirmées | Centralisées et modifiables depuis l'administration |
| Abus des formulaires | Limitation de fréquence, champ piège, délai minimal, réponses neutres |
| Avertissement `esbuild` (dépendance de `drizzle-kit`) | Outil de développement uniquement, absent du build de production (`npm audit --omit=dev` : 0 vulnérabilité) |
