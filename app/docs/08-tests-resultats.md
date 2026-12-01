# 08 — Tests et résultats

Exécutés le **1er décembre 2026** sur Windows 11, Node 24.14, PostgreSQL 18 local, build de production.

## 1. Synthèse

| Contrôle | Résultat |
|---|---|
| `eslint` | ✅ aucune erreur |
| `tsc --noEmit` | ✅ aucune erreur |
| `next build` | ✅ réussi |
| Migrations sur base vierge | ✅ ; initialisation idempotente |
| Tests unitaires et d'intégration (`npm test`) | ✅ **35 / 35** |
| Tests navigateur (`npm run test:e2e`) | ✅ **29 / 29** (Chromium ordinateur + Pixel 7), aucune erreur serveur |
| Accessibilité axe (WCAG 2 A/AA + bonnes pratiques, 11 écrans mobiles) | ✅ 0 violation |
| `npm audit --omit=dev` | ✅ 0 vulnérabilité |
| `npm audit` (outils de développement inclus) | ⚠️ 4 alertes modérées, non déployées |

## 2. Ce que couvrent les tests

- **Invitation** : enregistrement, PDF joint, aucune présence créée, anti-doublon, limitation, échec SMTP jamais annoncé comme envoyé.
- **Liens personnels** : jeton valide, faux, expiré ; empreinte seule en base ; PDF non public.
- **Présence** : oui, non, changement d'avis, plafond d'accompagnants, compteurs distincts.
- **Plan de table** : 6 réservations simultanées de la même place → 1 seule réussit ; conservation de l'ancienne place en cas de conflit ; capacité ; libération après absence ; aucun nom exposé.
- **Administration** : Argon2id, session, expiration, verrouillage, accès refusé sans session ou avec cookie forgé, export, modification des contenus visible sur le site, téléversement de photo.
- **Interface** : toutes les pages sans erreur console ni débordement, ouverture animée, enveloppe au clavier, galerie, en-têtes de sécurité, métadonnées de partage.
- **`admin:create`** (vérification manuelle scriptée) : mot de passe faible et saisies différentes refusés, saisie masquée, création, réinitialisation.

- **Erreurs** : 404 puis retour à l'accueil, annulation, protection contre les boucles, codes HTTP, **panne serveur réelle provoquée** (table renommée) avec référence et enregistrement, erreurs du navigateur captées et assainies, origine étrangère refusée. L'écran de panne de la mise en page racine (`global-error`) compile mais n'a pas été déclenché en test.

Incident observé une fois : lors d'une répétition ciblée, le serveur de test a refusé une connexion, sans trace d'erreur ; non reproduit ensuite (30/30 puis 29/29).

Les mesures des sections suivantes ont été prises avant l'ajout de la capture des erreurs.

## 3. Performances (mobile simulé : 4G lente, processeur × 4, serveur local)

| Page | FCP | LCP | CLS | Blocage (TBT) | JS | Total |
|---|---|---|---|---|---|---|
| Accueil, 1re visite | 0,94 s | 2,44 s | 0,000 | 389 ms | 156 Ko | 383 Ko |
| Accueil, visites suivantes | 0,99 s | 2,37 s | 0,000 | 282 ms | 156 Ko | 383 Ko |
| Invitation | 0,84 s | 0,84 s | 0,000 | 292 ms | 164 Ko | 237 Ko |
| Programme | 0,88 s | 0,88 s | 0,000 | 311 ms | 162 Ko | 233 Ko |
| Galerie | 0,88 s | 2,22 s | 0,000 | 308 ms | 163 Ko | 385 Ko |
| Plan de table | 1,11 s | 1,11 s | 0,000 | 314 ms | 169 Ko | 257 Ko |

| Objectif du plan | Statut |
|---|---|
| LCP < 2,5 s | ✅ (de justesse sur l'accueil) |
| CLS < 0,05 | ✅ |
| INP < 200 ms | ❔ non mesuré (nécessite des visiteurs réels) |
| JS initial < 120 Ko | ❌ **156–169 Ko** : essentiellement le socle React 19 + Next.js 16 |

Mesures prises avec les API du navigateur : **Lighthouse n'a pas pu s'exécuter** sur cette machine (erreur `NO_NAVSTART`). Relancez PageSpeed Insights après la mise en ligne.

## 4. Non vérifié

- Safari / iOS et Firefox (seul Chromium a été testé).
- Appareils physiques.
- Envoi par un vrai fournisseur SMTP et rendu dans Gmail, Outlook, Apple Mail (testé avec un serveur SMTP local).
- Déploiement Vercel et base Neon.
- Aperçu du lien dans WhatsApp (balises présentes et testées).
- Impression papier.
