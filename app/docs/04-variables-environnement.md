# 04 — Variables d'environnement

Modèle : `.env.example`. En local : `.env.local` (jamais versionné). En production : Vercel → *Project Settings* → *Environment Variables*.

| Variable | Obligatoire | Description |
|---|---|---|
| `DATABASE_URL` | oui | Chaîne PostgreSQL. Neon : utiliser la connexion **« Pooled »**, collée telle quelle. |
| `APP_SECRET` | oui en production | ≥ 32 caractères aléatoires. Signe les liens de téléchargement et anonymise les clés de limitation. |
| `NEXT_PUBLIC_SITE_URL` | oui | Adresse publique sans barre finale, ex. `https://mariage.exemple.com`. Utilisée dans les emails et les aperçus de lien. **Définir avant le build** ; redéployer après changement. |
| `SMTP_HOST` | oui en production | Serveur d'envoi. Absent en développement : les emails sont écrits dans `.data/outbox/`. Absent en production : les envois échouent explicitement. |
| `SMTP_PORT` | non (587) | 587 (STARTTLS) ou 465 (TLS). |
| `SMTP_SECURE` | non (`false`) | `true` uniquement avec le port 465. |
| `SMTP_USER` / `SMTP_PASSWORD` | selon fournisseur | Identifiants SMTP (clé SMTP, pas le mot de passe du compte). |
| `MAIL_FROM` | recommandé | `Élisabeth & Habib <invitation@votre-domaine>` — l'adresse doit être validée chez le fournisseur. |
| `MAIL_REPLY_TO` | non | Adresse de réponse. |
| `ADMIN_NOTIFY_EMAIL` | non | Reçoit une notification à chaque réponse. |
| `ADMIN_EMAIL` | pour `admin:create` | Adresse du compte administrateur. Inutile à l'exécution. |

Générer un secret :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**Le mot de passe administrateur n'est jamais une variable d'environnement** : il se saisit au clavier avec `npm run admin:create`.

## Exemple SMTP (Brevo)

```
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<identifiant SMTP Brevo>
SMTP_PASSWORD=<clé SMTP Brevo>
MAIL_FROM=Élisabeth & Habib <invitation@votre-domaine.com>
```

Vérifiez les quotas actuels de l'offre choisie avant la diffusion : chaque invité consomme au moins deux emails (invitation et confirmation).
