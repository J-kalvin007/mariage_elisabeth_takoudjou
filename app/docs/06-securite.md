# 06 — Sécurité et confidentialité

## 1. Administration

- Aucune inscription. Compte créé en ligne de commande ; mot de passe de 12 caractères minimum, 3 types, saisi masqué.
- Argon2id (m = 19 MiB, t = 2, p = 1). Vérification à temps comparable pour un compte inexistant.
- Session : jeton aléatoire de 256 bits, empreinte seule en base ; cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`.
- Expiration : 8 h d'inactivité, 7 jours au maximum. « Tout déconnecter » révoque toutes les sessions.
- 5 échecs → verrouillage 15 minutes ; limites par IP et par compte.
- Contrôle d'accès dans **chaque** page, action et route (`requireAdmin` / `currentAdmin`). `proxy.ts` n'est qu'une redirection de confort.
- Journal d'audit : connexions, échecs, modifications, exports.

## 2. Invités et formulaires

- Validation zod côté serveur ; requêtes paramétrées (Drizzle).
- Champ piège, délai minimal, limites : 12 demandes/heure par IP, 4/jour par adresse.
- Réponse identique pour une adresse connue ou nouvelle.
- Réponse de présence uniquement via le lien personnel ; l'identité vient du cookie, jamais du formulaire.
- Anti-CSRF : vérification d'origine native des actions serveur et cookie `SameSite` (`Lax` pour l'invité, afin que le lien reçu par email fonctionne). Les routes API sont en lecture seule.
- PDF servi seulement avec un jeton signé (24 h) ou une session invité.
- Export CSV neutralisant l'injection de formules.
- Photos téléversées : décodées puis ré-encodées (contenu vérifié, EXIF/GPS supprimés).

## 2 bis. Journal des erreurs

`POST /api/errors` : même origine uniquement, corps limité à 4 Ko, 40 signalements par heure et par visiteur, réponse neutre. Messages assainis avant stockage ; consultation réservée à l'administrateur.

## 3. En-têtes

CSP (aucune origine externe, `frame-ancestors 'none'`), HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.

## 4. Confidentialité

- Collecte : email, nom facultatif, réponse, accompagnants, message, places, téléchargements.
- Aucune IP en clair (empreinte à clé pour la limitation).
- Le plan public n'affiche jamais de nom.
- Suppression : **Invités** → fiche → « Supprimer » (efface toutes les données liées).
- Conservation annoncée : 3 mois après la cérémonie. **La purge est manuelle** (à effectuer vers fin mars 2027).

## 5. Limites connues

| Limite | Portée |
|---|---|
| La CSP autorise les scripts en ligne (`'unsafe-inline'`) | Les nonces obligeraient à rendre chaque page dynamiquement. Aucun contenu utilisateur n'est injecté en HTML. |
| Un lien personnel transféré permet de répondre à la place de son destinataire | Le message le précise ; l'administrateur peut corriger. |
| Accès ouvert : toute personne ayant l'adresse du site peut demander une invitation | Choix du propriétaire. Surveiller la liste des invités. |
| Une personne peut saisir l'adresse d'un tiers | Le tiers reçoit l'invitation ; aucune réponse n'est enregistrée sans lui. |
| Pas de double authentification administrateur | Utiliser un mot de passe long et unique. |
| « Accepté par le serveur d'envoi » ≠ « reçu » | Les rebonds se consultent chez le fournisseur SMTP. |

## 6. Secrets et dépôt

`.env*` est ignoré par Git (sauf `.env.example`). Le dossier `private/` et les photos du couple sont versionnés : **le dépôt Git doit rester privé**.

Audit des dépendances de production (`npm audit --omit=dev`) : 0 vulnérabilité au 01/12/2026. Des alertes existent sur des outils de développement (non déployés).
