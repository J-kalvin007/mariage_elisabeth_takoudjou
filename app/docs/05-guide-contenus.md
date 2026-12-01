# 05 — Guide des contenus

Connexion : `https://votre-site/admin/login`.

## 1. Sans toucher au code (administration)

| Je veux modifier… | Où |
|---|---|
| Noms, date, heure, lieu, formules, lien de carte | **Événement** |
| Consignes vestimentaires | **Événement** → Textes de l'invitation |
| Contacts publiés (6 maximum) | **Événement** → Contacts |
| Dédicace, coordonnées de Calvin | **Événement** → Dédicace |
| Ouvrir / fermer les réponses | **Événement** → Réponses et plan de table |
| Mode du plan : choix libre, consultation, masqué | **Événement** |
| Étapes du programme (ajout, ordre, masquage) | **Programme** |
| Photos de la galerie (ajout, ordre, description) | **Galerie** |
| Tables, places, attributions | **Tables** |
| Invités : réponse reçue par téléphone, renvoi, suppression | **Invités** |
| Télécharger l'affiche (WhatsApp, statut, PDF) | **Tableau de bord** |

Les changements apparaissent immédiatement sur le site.

### Plan de table réel
1. **Tables** → « Vider la salle » (efface la disposition d'exemple).
2. Ajouter les tables, les placer en les faisant glisser.
3. **Événement** → décocher « disposition d'exemple ».
4. En mode « consultation », attribuer les places table par table.

## 2. ⚠️ Après un changement de nom, date, heure, lieu ou formule

L'affiche à l'écran se met à jour seule, **mais le PDF envoyé par email doit être régénéré** (le tableau de bord affiche une alerte) :

```bash
# .env.local : DATABASE_URL pointant sur la base de production
npm run build && npm start          # dans un premier terminal
npm run poster:render               # dans un second
git add private app/opengraph-image.* && git commit -m "Affiche mise à jour"
git push                            # redéploie le site
```

Le build lit la base au moment où il s'exécute : faites bien `build` après avoir modifié les informations.

## 3. Remplacer les photos principales (originaux HD)

1. Remplacer dans `assets/images/` en conservant les noms :
   - `image_mariage_05.jpeg` : affiche, accueil, partage ;
   - `image_mariage_03.jpeg` : ouverture animée (le geste du cœur) ;
   - `image_mariage_04.jpeg` : dédicace.
2. `npm run images`
3. Régénérer l'affiche (section 2) et la charte (`npm run charte`).

**Photo de l'ouverture** : la découpe suit le tracé entre les deux visages de la photo actuelle (format 3:4). Avec une autre photo, il faut ajuster les polygones `.intro-half-left` / `.intro-half-right` dans `app/globals.css`. Un original HD de la **même** prise de vue, même cadrage, ne demande rien.

## 4. Valeurs initiales

`lib/content/defaults.ts` ne sert qu'à la première initialisation d'une base vide. Ensuite, l'administration fait foi.
