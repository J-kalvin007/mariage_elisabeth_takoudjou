# 07 — Installation et déploiement

## A. En local (Windows, macOS, Linux)

Prérequis : Node.js ≥ 22.12 (testé avec 24.14). Aucune installation de PostgreSQL.

```bash
npm install
copy .env.example .env.local        # puis renseigner (cp sous Linux/macOS)
npm run db:local                    # terminal 1 : PostgreSQL sur le port 5433
npm run db:migrate && npm run db:seed
npm run admin:create                # ADMIN_EMAIL dans .env.local
npm run dev                         # http://localhost:3000
```

Sans SMTP, les emails sont écrits dans `.data/outbox/*.eml`.

| Commande | Rôle |
|---|---|
| `npm run build` / `npm start` | production locale |
| `npm run typecheck` / `npm run lint` | contrôles |
| `npm test` | tests unitaires et d'intégration |
| `npm run test:e2e` | tests navigateur (après `build`) |
| `npm run images` | dérivés des photos |
| `npm run poster:render` | PDF et images de l'affiche (site démarré ; `RENDER_URL` si autre port) |
| `npm run charte` | charte graphique |
| `npx playwright install chromium` | navigateur pour l'affiche et les tests |

### Dépannage
- **« Cannot find native binding » / « stratégie de contrôle d'application a bloqué ce fichier »** : Windows (Smart App Control) bloque parfois un binaire non signé. Réessayez ; le déploiement sur Vercel (Linux) n'est pas concerné.
- **Port 5433 occupé** : une base locale tourne déjà.

## B. Mise en ligne : Vercel + Neon

> Ces étapes n'ont **pas** été exécutées : elles nécessitent vos comptes.

### 1. Base Neon
Créer un projet (région Europe), copier la chaîne **Pooled connection**.

### 2. Dépôt
Pousser le projet sur un dépôt Git **privé** (il contient les photos et le PDF).

### 3. Vercel
- *Add New → Project*, importer le dépôt.
- Variables d'environnement (voir [04](04-variables-environnement.md)) : `DATABASE_URL`, `APP_SECRET`, `NEXT_PUBLIC_SITE_URL`, SMTP.
- Choisir la région des fonctions proche de la base (ex. Francfort).
- Vercel exécute `npm run vercel-build` : **migrations**, données initiales (sans écraser l'existant), build.
- Ne pas réutiliser la base de production pour les déploiements de prévisualisation.

### 4. Domaine et emails
- Ajouter le domaine dans Vercel.
- Chez le fournisseur SMTP, authentifier le domaine : **SPF, DKIM, DMARC** (indispensable contre le classement en spam).

### 5. Compte administrateur
Depuis votre machine, avec `DATABASE_URL` de production et `ADMIN_EMAIL` dans `.env.local` :

```bash
npm run admin:create
```

Puis remettre `.env.local` sur la base locale.

### 6. Affiche
Vérifier les informations dans **Événement**, puis régénérer (voir [05](05-guide-contenus.md), section 2) pour que le PDF corresponde à la base de production et à l'adresse définitive.

### 7. Vérifications avant diffusion
- [ ] Demander une invitation vers Gmail, Outlook et un iPhone ; vérifier la boîte de réception **et** les spams.
- [ ] Ouvrir le PDF reçu.
- [ ] Répondre avec le lien reçu, puis vérifier le tableau de bord.
- [ ] Partager le lien sur WhatsApp : la miniature doit apparaître.
- [ ] Supprimer les invités de test.
- [ ] Remplacer ou masquer le plan de table d'exemple.
- [ ] Renseigner les contacts.

## C. Sauvegarde

- Neon propose la restauration à un instant donné (durée selon l'offre).
- Export régulier des invités : **Invités → Exporter en CSV**.
- Sauvegarde complète : `pg_dump "$DATABASE_URL" > sauvegarde.sql`.

## D. Réinitialiser le mot de passe administrateur

```bash
npm run admin:create -- --reset
```
