# Plan v2 : style Lammana pour Flower Weekend

Dec 18, 2026 · @Victor de Chaisemartin

## Résumé

Le passage du style Toybox au style Lammana prend 10 étapes Claude Code : la palette, la typo et les effets changent, mais les composants Toybox (Button, Sticker, Chip, icons, Mascot) restent et sont recolorés. Les étapes 1 à 3 changent les règles, les couleurs et la police, ce qui transforme déjà toute l’app d’un coup. Les étapes 4 à 8 refont les boutons, le texte hors des boîtes, l’accueil, la navigation et les écrans. L’étape 9 ajoute les transitions, et l’étape 10 fait le ménage.

Ce qui change par rapport à aujourd’hui (tes deux captures) :

- Le fond bleu ciel devient rose, avec des formes crème en arrière-plan, et le marine devient un brun cacao.
- Le titre « Flower Weekend » passe d’une police arrondie détourée à une grotesque très large et très grasse, en jaune avec une extrusion orange en 3D, comme « The Hall of Fame ».
- Le texte hors des boîtes (« Le week-end commence dans », « Annonces », « Aucune annonce pour l’instant ») est stylé lui aussi : gros titres extrudés, petites étiquettes en capitales étroites, plus d’emoji.
- Les boutons sont blancs au repos et ne se colorent qu’à l’appui ou quand ils sont choisis.
- Les compteurs et les appels à l’action deviennent des étoiles dentelées (« starbursts »), et un bandeau jaune défile en haut.
- Les cartes apparaissent avec un petit rebond, les étoiles tournent doucement, et on passe d’une page à l’autre avec une transition.

**Comment l’utiliser.** Une session Claude Code neuve (ou `/clear`) par étape, tu colles le prompt, tu relis le diff, tu regardes l’app en largeur téléphone, puis tu fais un commit. L’étape 1 réécrit les règles de `CLAUDE.md`, donc chaque session suivante les connaît. Les prompts sont en anglais comme ton `CLAUDE.md`, mais tu peux les écrire en français.

**Avant l’étape 1.** Le fichier `Toybox stickers redesign plan.md` n’est pas suivi par git à la racine du dépôt. Supprime-le ou ajoute-le dans un dossier `docs/`, pour qu’il ne se retrouve pas dans un commit par erreur.

## La nouvelle direction

### Palette

Six couleurs reprises de tes références. L’astuce : on garde les noms `ink`, `sun` et `tomato` déjà utilisés partout dans le code (`text-ink` apparaît 153 fois) et on change seulement leur valeur. On renomme `sky` en `blush` et `violet` en `cream`.

| Nom | Couleur | Rôle |
| --- | --- | --- |
| `blush` (ex `sky`) | rose `#F5C3BC` | Fond des pages |
| `cream` (ex `violet`) | crème `#FDEBD3` | Formes en arrière-plan, cartes calmes |
| `sun` | jaune `#F6C445` | Gros titres, étoiles, bandeau, état choisi |
| `tomato` | orange `#EE5427` | Bandeaux de titre, extrusions, ombres dures, contours |
| `brick` (nouveau) | brique `#B8300E` | Petites étiquettes en couleur, liens |
| `ink` | cacao `#3D1C10` (au lieu du marine) | Texte courant, contours des boutons, barre du bas |
| blanc | `#FFFFFF` | Boutons au repos, cartes |

**Contraste, à respecter.** J’ai calculé les ratios. Le cacao passe partout (9,4 sur jaune, 9,8 sur rose, 15 sur blanc). L’orange sur jaune ou sur rose ne fait que 2,2, et le jaune sur rose 1,0 : ces paires ne servent qu’aux très gros titres décoratifs, où l’extrusion dessine le bord des lettres, jamais au texte qu’on doit lire. La brique passe pour le petit texte sur blanc (6,1) et cacao, et pour le texte de 24 px ou plus sur jaune (3,7) et rose (3,9).

### Répartition des couleurs

- **Page :** fond rose, avec 2 ou 3 grandes formes crème arrondies fixées dans les coins, comme sur la capture « Hall of Fame ».
- **Haut de l’app :** un bandeau jaune qui défile lentement, avec le nom de l’événement, la date et des petites icônes en orange.
- **En-tête de chaque page :** un bandeau orange pleine largeur, pas une carte, avec le titre de la page en jaune extrudé. Il remplace la carte rouge du Planning et le titre « Annonces » sur fond bleu.
- **Cartes :** blanches ou crème, contour orange de 3 px, ombre dure orange décalée. Une seule carte jaune par écran au maximum, pour ce qui compte le plus.
- **Étoiles dentelées :** jaunes sur fond rose, orange sur fond jaune. Elles portent les chiffres (compte à rebours, participants, voitures) et les actions principales.
- **Barre du bas :** pilule cacao, élément actif sur jaune.

### Typographie

Une seule famille, **Archivo**, en police variable (gratuite sur Google Fonts, avec un axe de largeur de 62 % à 125 % et des graisses jusqu’à 900). Trois usages :

- **Titres :** Archivo très large (125 %) et noire (900), en capitales serrées, jaune avec une extrusion orange en escalier de 6 à 8 px. Ça donne l’effet « Online menu » et « BIG » de tes captures.
- **Étiquettes hors des boîtes :** Archivo étroite (62 %), grasse, en capitales, en brique sur rose. C’est le style de « VIEW MENU » dans l’étoile. Exemples : « Le week-end commence dans », « Jours », « Participants ».
- **Texte courant :** Archivo normale (100 %), 500 et 700, en cacao. Elle remplace Nunito.

Bagel Fat One, Lilita One et Nunito sont retirées. Le texte vide (« Aucune annonce pour l’instant ») passe en cacao, centré sous une petite étoile, sans emoji.

### Boutons

- **Au repos :** fond blanc, contour cacao de 3 px, texte cacao, ombre dure orange de 4 px.
- **Survol :** le bouton monte de 2 px et l’ombre grandit à 6 px.
- **Appui :** fond jaune, le bouton descend dans son ombre (1 px), petite compression de 3 %.
- **Choisi** (onglet actif, choix coché) : reste jaune.
- **Action principale** d’un écran (par exemple « Rejoindre ») : une étoile orange avec le texte cacao en capitales étroites.
- **Supprimer :** blanc au repos, contour brique, et brique pleine à l’appui.

### Transitions et effets

- Les cartes apparaissent en montant de 16 px avec un petit rebond, l’une après l’autre (60 ms d’écart).
- Les étoiles tournent très lentement (1 tour en 40 s) et accélèrent au survol.
- Les chiffres du compte à rebours glissent vers le haut quand ils changent.
- Les titres extrudés « se posent » à l’arrivée : l’extrusion passe de 0 à 8 px.
- Les pages changent avec une transition native (View Transitions). Next.js 16 a un guide pour ça dans `node_modules/next/dist/docs/app/guides/view-transitions.md`.
- Le bandeau du haut défile en continu.
- Tout s’arrête quand le téléphone demande moins d’animations (réglage « Réduire les animations »).

La librairie `motion` est déjà dans ton `package.json`, donc pas de nouvelle dépendance.

## Les étapes

**Étape 1. Écrire les nouvelles règles dans CLAUDE.md**

Fichiers : `CLAUDE.md` (section Design seulement).

```text
Replace the Design section of CLAUDE.md with the new "Lammana" direction, which replaces Toybox. Palette: blush #F5C3BC page, cream #FDEBD3, sun #F6C445, tomato #EE5427, brick #B8300E, ink #3D1C10 (cocoa) for text, button borders and the bottom bar, white. Contrast rules: body text is always ink; brick only for small text on white or ink, or 24px+ on sun and blush; tomato on sun, tomato on blush and sun on blush only for huge decorative titles with an extrusion, never for text people must read. Typography: one variable font, Archivo. Titles: width 125, weight 900, uppercase, tight leading, sun with a stepped tomato extrusion (class .extrude). Labels outside boxes: width 62, bold, uppercase, brick (class .kicker). Body: width 100, 500 and 700. Layout: blush page with cream blobs, a sun marquee at the top, a full-bleed tomato band with the page title, white or cream cards with a 3px tomato border and a hard tomato shadow, at most one sun card per screen, starbursts for numbers and main actions. Buttons: white at rest with a 3px ink border and a 4px tomato hard shadow; lift on hover; sun and pushed into the shadow when pressed; sun when selected. No emoji, no gradients, no blur. Every animation stops under prefers-reduced-motion. Keep every other section of CLAUDE.md. Do not touch code.
```

**Étape 2. Changer la palette**

Fichiers : `tailwind.config.ts`, `app/globals.css`, `app/layout.tsx`, `app/manifest.ts`, et un renommage mécanique de `sky` et `violet` dans les fichiers de `app/` et `components/` qui les utilisent (36 fichiers).

```text
In tailwind.config.ts set ink to #3D1C10, sun to #F6C445 and tomato to #EE5427, add brick #B8300E, and replace sky with blush #F5C3BC and violet with cream #FDEBD3. Rename every sky and violet class in app and components to blush and cream (bg-sky to bg-blush, bg-violet to bg-cream and so on); where white text sat on violet, switch it to ink. Change the sticker shadows to tomato: sticker 5px 5px 0 #EE5427, sticker-lg 8px 8px 0, sticker-press 1px 1px 0, and add btn (4px 4px 0 #EE5427) and btn-hover (6px 6px 0). In globals.css make .sticker use border-tomato, and add .extrude (stepped text-shadow in tomato, 1px to 8px on the diagonal, plus a 1px tomato -webkit-text-stroke with paint-order stroke) and .kicker. Set the theme colour in layout.tsx and manifest.ts to tomato and the background to blush. Run npm run check.
```

Après cette étape, toute l’app a déjà les nouvelles couleurs : c’est la plus grosse différence visuelle pour le moins de travail.

**Étape 3. Passer à Archivo et refaire le titre**

Fichiers : `app/fonts/` (ajout d’Archivo variable et de sa licence OFL, retrait de Bagel Fat One, Lilita One et Nunito), `app/layout.tsx`, `tailwind.config.ts` (fontFamily), `app/globals.css`, `components/ui/EventTitle.tsx`, nouveau `components/ui/Display.tsx`, nouveau `components/ui/Kicker.tsx`.

```text
Add Archivo as one local variable font file with both the wdth (62 to 125) and wght axes, with its OFL licence, and remove Bagel Fat One, Lilita One and Nunito. Expose it as --font-archivo and use it for body (wdth 100). Add fontFamily display and kicker that use the same font with font-variation-settings for width 125 weight 900, and width 62 weight 700. EventTitle becomes Archivo width 125 weight 900, uppercase, sun with the .extrude effect, no outline. Create Display.tsx (an h1 or h2 in that style, sizes md, lg, xl) and Kicker.tsx (small condensed uppercase brick label). Run npm run check.
```

**Étape 4. Boutons blancs et éléments de décor**

Fichiers : `components/ui/Button.tsx`, `Tabs.tsx`, `Chip.tsx`, `ManageButtons.tsx`, `form.tsx` (choix et interrupteurs), nouveau `components/ui/Starburst.tsx`, nouveau `components/ui/Marquee.tsx`, nouveau `components/ui/Blobs.tsx`.

```text
Restyle Button with the button rules in CLAUDE.md: white at rest, 3px ink border, shadow-btn; on hover translate -2px and shadow-btn-hover; when active, bg-sun, translate 3px and shadow-sticker-press, scale 0.97; keep variants but make all of them white at rest except danger, which is white with a brick border and fills brick with white text when pressed. Tabs and the choices in form.tsx use the same look, with the selected one in sun. Create Starburst.tsx: an SVG burst with 18 to 24 points, a fill colour and an optional tomato outline, a centred slot for content, size prop; it must work as a button or a plain decoration. Create Marquee.tsx: a sun band with tomato text and icons scrolling left in a loop, duplicated content so there is no gap, paused under reduced motion and aria-hidden with a visually hidden static copy. Create Blobs.tsx: 2 or 3 large cream rounded shapes fixed in the corners behind the content, aria-hidden. Run npm run check.
```

**Étape 5. Le cadre de page et le texte hors des boîtes**

Fichiers : `app/layout.tsx`, `components/ui/PageHeader.tsx`, `components/ui/Divider.tsx`, `components/ui/LoadFailed.tsx`, `components/features/planning/PosterHeader.tsx`, `lib/i18n/fr.ts` et `en.ts` (emoji restants dans les titres, comme le mégaphone et la fleur).

```text
In app/layout.tsx add Blobs behind main and the Marquee at the top (event name, date and place, separated by small icons), hidden on auth, join and setup like BottomNav. PageHeader becomes a full-bleed tomato band: EventTitle small at the top, the page title with Display in sun with .extrude, and the subtitle as a Kicker in cream. PosterHeader on the planning page uses the same band instead of the red card. Divider becomes a wavy tomato line. Empty and error states show a small sun Starburst above a centred ink sentence. Remove the remaining emoji from page titles and empty states in both i18n files. Run npm run check.
```

**Étape 6. L’accueil : compte à rebours et chiffres**

Fichiers : `components/features/announcements/CountdownBanner.tsx`, `AnnouncementCard.tsx`, `DinnerVote.tsx`, `app/announcements/page.tsx`.

```text
On the news page: the 'Le week-end commence dans' line is a Kicker above the countdown, outside any box. Each countdown unit is a sun Starburst with the number in Archivo width 125 weight 900 ink and the unit as a Kicker below; the date under them in ink. The participants and cars counts become two cream stickers with the number in Display tomato (it is large enough for contrast) and the label as a Kicker. 'Gérer les annonces' becomes a white Button. Announcement cards and the dinner vote use white stickers with tomato borders; the leading vote option is sun. Run npm run check.
```

**Étape 7. Barre du bas et bannière démo**

Fichiers : `components/layout/BottomNav.tsx`, `components/demo/DemoBanner.tsx`, `components/features/admin/AdminNav.tsx`, `CountChip.tsx`.

```text
BottomNav: an ink pill with cream icons; the active item on a sun pill with ink text and a 3px tomato hard shadow; a short squash animation when an item is tapped. DemoBanner: an ink band with cream text and white buttons, the chosen persona in sun. AdminNav uses Tabs. CountChip is a small sun Starburst with the count. Run npm run check.
```

**Étape 8. Les autres écrans**

Fichiers : `components/features/` (cars, map, sleeping, planning, lineup, scores), `app/` (pages des mêmes zones, profil, auth, join, setup, admin), `components/ui/Mascot.tsx`, `components/features/map/travel-map.css`, `public/artists/*.svg`.

Fais cette étape en 3 sessions : voyages et couchages, puis planning, artistes et scores, puis profil, connexion et admin. Le même prompt sert aux trois, avec la liste des fichiers de la session.

```text
Go through these files and apply the Lammana rules in CLAUDE.md, using Button, Sticker, Chip, Display, Kicker, Starburst and the icons. Section titles outside boxes use Display or Kicker, never plain bold text. Each screen keeps at most one sun card; free seats, free beds and ranking numbers go in small Starbursts. Recolour the Mascot to sun with ink lines, the Leaflet popups and pins in travel-map.css to white, tomato and ink, and the four pictures in public/artists to the new palette with the same file names. Change only styling and markup, not data or behaviour. Check loading, empty and error states. Run npm run check.
```

**Étape 9. Transitions et effets**

Fichiers : `app/layout.tsx`, `next.config.ts` (si le guide le demande), nouveau `components/ui/Reveal.tsx`, `components/ui/Starburst.tsx`, `components/ui/Display.tsx`, `components/features/announcements/CountdownBanner.tsx`, `app/globals.css`.

```text
Read node_modules/next/dist/docs/app/guides/view-transitions.md and add page transitions as it describes: the old page slides down and fades, the new one rises in, 250ms. Wrap the app in motion's MotionConfig with reducedMotion="user". Create Reveal.tsx with motion: children rise 16px and fade in with a spring (stiffness about 400, damping about 22), staggered by 60ms, once when they enter the viewport; use it for card lists and replace the .rise CSS. Starburst spins once every 40s and faster on hover. Display titles animate their extrusion from 0 to 8px when they first appear. Countdown digits slide up when they change. Everything stops under reduced motion. Run npm run check.
```

**Étape 10. Ménage**

Fichiers : `components/ui/PastelButton.tsx` et `FlowerDivider.tsx` (encore présents et importés par une dizaine de fichiers), `app/fonts/`, `tailwind.config.ts`, `app/globals.css`, `README.md`.

```text
Move every import of PastelButton to Button and of FlowerDivider to Divider, then delete both files. Remove the drift animation if unused and any font files no longer loaded. Search app, components and lib for sky, violet, the old hex values #1A1A2E, #BFE3FF, #7B5CFF, #D2381C, #FFD23F, for shadow-sm, shadow-md, bg-gradient, backdrop-blur and for emoji, and fix each one. Update the README if it describes the old look. Run npm run check.
```

## Vérifications après chaque étape

- [ ] `npm run check` passe.
- [ ] Les écrans touchés sont bons en 360 px et 390 px de large, en mode démo, en invité et en admin.
- [ ] Aucun texte à lire n’est en orange sur jaune, orange sur rose ou jaune sur rose. Le skill `/a11y-enforcer:contrast` de Claude Code vérifie une paire de couleurs.
- [ ] Tab atteint chaque bouton, le focus se voit, la fiche se ferme avec Échap.
- [ ] Avec « Réduire les animations » activé sur le téléphone ou le Mac, plus rien ne bouge ni ne défile.
- [ ] Un commit par étape.

## Points ouverts

- **refactoro.design** : je n’ai pas pu ouvrir le site depuis cette session, donc la palette et les effets viennent de tes 3 captures et de la [page Behance de Lamanna’s](https://www.behance.net/gallery/131801801/LAMANNAS) (oranges, jaunes, crèmes, roses et bruns). Si le site montre un effet précis que tu veux, envoie une capture ou décris-le et je l’ajoute à l’étape 9.
- **Police** : Archivo est le choix gratuit le plus proche des titres larges de tes captures. Si tu préfères un autre look, Dela Gothic One ou Rubik Mono One (aussi sur Google Fonts) se branchent à l’étape 3 sans changer le reste.
- **Fond par page** : le plan garde le rose partout et change seulement le bandeau de titre. Une autre option est une couleur de fond par page (rose pour l’accueil, jaune pour le planning, orange pour les scores), plus proche des sections du site Lammana mais plus chargée.
