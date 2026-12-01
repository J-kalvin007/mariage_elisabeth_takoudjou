# 02 — Charte graphique « La Mandorle »

Version visuelle complète (12 pages) : [`charte/charte-graphique.html`](charte/charte-graphique.html) et [`charte/charte-graphique.pdf`](charte/charte-graphique.pdf). Régénération : `npm run charte`.

## 1. Concept

La **mandorle** est l'intersection de deux cercles égaux : deux vies distinctes qui créent un espace commun. Figure de l'iconographie chrétienne, elle évoque aussi l'arche d'une église. Valeurs : union, foi, retenue, joie.

## 2. Logo

- **Symbole** : deux cercles (chaque centre sur l'autre), mandorle en laiton, monogramme **E·H** dont le trait médian est commun.
- **Logotype** : Poppins Light en capitales espacées ; date en Poppins Medium.
- **Variantes** : horizontale (référence), verticale, symbole seul, compacte (sans cercles), négatif, monochrome.
- **Zone de protection** : la moitié de la hauteur du symbole.
- **Tailles minimales** : horizontal 30 mm / 150 px ; symbole 10 mm / 32 px (compacte en dessous).
- **Interdits** : déformer, pivoter, recolorer, dégradé, ombre ou halo, remplacer le monogramme par du texte.

Sources : `components/brand/geometry.ts` (géométrie unique), `components/brand/logo.tsx`, `public/brand/`, `app/icon.svg`.

## 3. Couleurs

| Nom | HEX | RVB | CMJN (indicatif) | Rôle |
|---|---|---|---|---|
| Nuit de Lomé | `#121B33` | 18 27 51 | 95 85 45 60 | Titres, aplats, négatif |
| Bleu cérémonie | `#24355F` | 36 53 95 | 95 80 30 20 | Secondaire, ornements |
| Ivoire | `#F6F1E7` | 246 241 231 | 3 5 10 0 | Fond dominant |
| Porcelaine | `#FCFAF5` | 252 250 245 | 1 1 4 0 | Surfaces |
| Champagne | `#D4BC8E` | 212 188 142 | 15 24 48 2 | Filets, ornements (jamais de texte sur clair) |
| Laiton | `#80612C` | 128 97 44 | 30 50 95 30 | Surtitres |
| Rose poudré | `#E8CBC2` | 232 203 194 | 6 22 18 0 | Touche ponctuelle |
| Pierre | `#5E5A54` | 94 90 84 | 50 45 50 35 | Texte secondaire |

Contrastes mesurés : nuit/ivoire 15,2:1 · pierre/ivoire 6,1:1 · laiton/ivoire 5,1:1 · champagne/nuit 9,3:1.
Source unique : `lib/content/brand.ts`, reprise dans `app/globals.css` (`@theme`).

## 4. Typographie

**Poppins exclusivement** : 300, 300 italique, 400, 500, 600. Fichiers WOFF2 sous-ensemble latin (~8 Ko chacun) dans `app/fonts/Poppins/web/`, chargés par `next/font/local`. Licence : `app/fonts/Poppins/OFL.txt`.

Les messageries (Gmail, Outlook) ignorent les polices web : les emails déclarent Poppins avec Arial en secours. Les PDF intègrent Poppins.

## 5. Composition

- Base d'espacement 4 px ; marge latérale `clamp(1.25rem, 4vw, 3rem)` ; sections `clamp(4.5rem, 10vw, 8.5rem)`.
- Angles droits, hauteur de bouton 48 px, un bouton principal par zone.
- Surfaces porcelaine, filet 1 px `#E3D9C6`.
- Rameaux (`components/brand/ornament.tsx`) : en marge, jamais sous un texte ni sur un visage.
- Photographies en arche (`clip-arch`), jamais retouchées ni étirées.

## 6. Mouvement

Transitions 160–200 ms ; ouverture 4,4 s (ignorable, une fois par session) ; enveloppe 1,5 s ; courbe `cubic-bezier(0.22, 0.61, 0.36, 1)` ; `prefers-reduced-motion` respecté.

## 7. Déclinaisons

| Support | Format | Fichier |
|---|---|---|
| WhatsApp / fil | 1080 × 1350 | `private/affiche-1080x1350.png` |
| Statut / story | 1080 × 1920 | `private/affiche-1080x1920.png` |
| Invitation PDF | 8 × 10 in, vectoriel | `private/invitation.pdf` |
| Haute définition | 2304 × 2880 | `private/affiche-impression.png` |
| Partage de lien | 1200 × 630 | `app/opengraph-image.jpg` |

**Écart assumé avec le plan** : le PDF est au format 4:5 (8 × 10 in) et non A5 avec fond perdu, afin d'être strictement identique à l'affiche. Un tirage à fond perdu nécessitera les photos originales.
