# 09 — Bilan et points à traiter

Au 1er décembre 2026 — **mariage civil dans 14 jours, cérémonie religieuse dans 18 jours.**

## 1. Livré et testé en local

Identité et logo · charte (HTML + PDF) · affiche (PDF et images) · ouverture animée · enveloppe · accueil, invitation, présence, programme, couleurs, galerie, lieu, contact et dédicace, confidentialité · plan de table · emails (invitation avec PDF, confirmations, notification) · base de données · administration · documentation.

**Le site n'est pas encore en ligne.**

**Écrans d'erreur** (1er décembre) : nouvel écran illustré avec retour à l'accueil après 5 s, capture des erreurs serveur et navigateur, rubrique **Erreurs** dans l'administration ([architecture](03-architecture-technique.md), section 8).

## 2. À confirmer par vous

| # | Point | Valeur actuellement utilisée |
|---|---|---|
| 1 | ⚠️ **Mariage coutumier** : le programme fourni dit « **mercredi** 17 décembre 2026 », or le 17 est un **jeudi** (le mercredi est le 16). | Jeudi 17 décembre (jour calculé d'après la date) |
| 2 | Date de la cérémonie (le descriptif disait 19 novembre) | Samedi 19 décembre 2026, 10 h |
| 3 | Nom du marié (« Koko Habib » / « Koku ») | Habib KOKO ; monogramme E·H |
| 4 | Orthographe | Élisabeth (accentuée) |
| 5 | Intitulé de l'église | Église Rencontre Prophétique Internationale |
| 6 | Salle de réception et tables | **Exemple** : 8 tables de 8, signalé comme tel |
| 7 | Accompagnants maximum | 2 |

Le logo contient les initiales : si le prénom du marié change d'initiale, le monogramme doit être redessiné (`components/brand/geometry.ts`).

## 3. À fournir avant diffusion

- [ ] Comptes Neon et Vercel, nom de domaine, identifiants SMTP ([07](07-installation-deploiement.md))
- [ ] Adresse du compte administrateur (`ADMIN_EMAIL`) puis `npm run admin:create`
- [ ] Contacts, consignes vestimentaires, lien de carte exact
- [ ] Vos coordonnées professionnelles (facultatif)
- [ ] Photos originales haute définition (facultatif, utile pour l'impression)
- [ ] Relire l'affiche **avant** le premier envoi

## 4. Écarts par rapport au plan validé

| Prévu | Réalisé | Raison |
|---|---|---|
| PDF A5 + 3 mm de fond perdu, puis A4 | PDF 8 × 10 in (4:5) | Fidélité stricte à l'affiche |
| PGlite en local | PostgreSQL embarqué | PGlite incompatible avec les connexions parallèles |
| Vitest | Lanceur de tests de Node | Binaire bloqué par le contrôle d'application Windows |
| Réordonnancement par glisser-déposer | Boutons monter / descendre | Accessibilité et simplicité |
| Zoom par pincement dédié | Boutons +/− et défilement | Fiabilité tactile |
| Apparition au défilement sur tous les navigateurs | Apparition au défilement là où le navigateur la gère | Sans JavaScript ; sinon contenu affiché directement |
| JS initial < 120 Ko | 156–169 Ko | Socle du framework |
| Laiton `#8A6A32` | `#80612C` | Meilleur contraste |
| Tests multi-navigateurs | Chromium seul | Non réalisé |
| Lighthouse | Mesures navigateur | Outil en échec sur la machine |

## 5. Environnement local

- `.env.local` a été créé avec un secret aléatoire et `ADMIN_EMAIL=admin@example.test` **(à remplacer)**.
- Base locale : `npm run db:local` (à relancer à chaque session), données dans `.data/`.
- Aucun commit n'a été fait pour la dernière série de travaux.

## 6. Après le mariage

Exporter les réponses, puis supprimer les données personnelles avant fin mars 2027 ([06](06-securite.md)).
