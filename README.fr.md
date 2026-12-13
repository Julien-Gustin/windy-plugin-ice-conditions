# 🧊 Conditions cascade de glace : un plugin Windy

[English](README.md) · **Français**

Un plugin pour [Windy](https://www.windy.com) qui estime **les conditions de cascade de glace à partir de la météo**, en tout point de la carte : y a-t-il de la glace, tient-elle, et quelles heures sont les meilleures aujourd’hui ou demain. Gratuit, en français et en anglais, sur ordinateur et téléphone.

> ⚠️ **C’est un indice météo, pas un rapport sur la glace.** Il ne voit pas la vraie glace : ni son épaisseur, ni sa cohésion, ni son accroche, ni sa sécurité. Il ne remplace ni le bulletin d’avalanche ni votre jugement sur place.

<!-- latest:start -->
**Dernière version publiée : 1.0.25** (2026-12-13)

Adresse d’installation, à coller dans Windy (voir [Installer](#installer)) :

```
https://windy-plugins.com/17214180/windy-plugin-ice-conditions/1.0.25/plugin.min.js
```

Nouveautés : [CHANGELOG.md](CHANGELOG.md) (en anglais).
<!-- latest:end -->

| Ordinateur | Téléphone |
|---|---|
| <img src="docs/screenshots/windy-desktop.png" alt="Le plugin dans Windy sur ordinateur : scores d’aujourd’hui et demain, lieu et réglages du site, couche des scores et verdict" width="560"> | <img src="docs/screenshots/phone-small-fr.png" alt="Le plugin sur téléphone : petit résumé en bas de la carte" width="220"> |

<sub>Ordinateur : dans Windy (v1.0.23, interface en anglais). Téléphone et gros plans plus bas : page de test du projet, avec un fond OpenStreetMap ; dans Windy, le plugin est identique, sur la carte de Windy.</sub>

## Sommaire

- [Installer](#installer)
- [Utiliser le plugin](#utiliser-le-plugin)
- [Lire les scores](#lire-les-scores)
- [Partager, coût et limites](#partager-coût-et-limites)
- [Pour les développeurs](#pour-les-développeurs)
- [Publier une nouvelle version](#publier-une-nouvelle-version)
- [Comment les scores sont calculés](#comment-les-scores-sont-calculés)
- [Limites](#limites)
- [Crédits et licence](#crédits-et-licence)

## Installer

Le plugin a été proposé à la galerie publique de Windy et attend leur validation. Une fois validé, on le trouve dans le menu ☰ → **Plugins**. En attendant, on l’installe depuis son adresse :

1. Copiez l’**adresse d’installation** ci-dessus. Elle correspond toujours à une version précise.
2. Sur [windy.com](https://www.windy.com) (ordinateur) ou dans Windy sur votre téléphone, ouvrez le menu ☰ → **Plugins**, et choisissez d’installer un plugin **depuis une URL**. Connectez-vous à Windy si c’est demandé.
3. Collez l’adresse et validez. Le plugin 🧊 **Conditions cascade de glace** apparaît dans vos plugins.

**Quelle version ai-je ?** Elle est écrite à côté du titre sur ordinateur (`Conditions cascade de glace v1.0.22`), et en bas à droite de la petite vue sur téléphone.

**Mettre à jour :** Windy garde la version installée et ne la met pas à jour tout seul. Pour mettre à jour, supprimez le plugin, puis installez la nouvelle adresse indiquée en haut de cette page. À faire sur chaque appareil (ordinateur et téléphone).

## Utiliser le plugin

Un tour du panneau dans Windy : couche des scores, verdict, heure par heure, favoris, chaque onglet, puis demain :

<img src="docs/screenshots/windy-demo.gif" alt="Le panneau du plugin dans Windy : couche des scores, verdict, heure par heure, favoris, puis chaque onglet (Aperçu, Glace, Météo, Neige, Modèles) et le passage à demain" width="820">

### 1. Choisir un lieu

Ouvrez le plugin, puis **cliquez sur la carte** à l’endroit de la cascade. Vous pouvez aussi taper un lieu ou des coordonnées (`45.98, 6.93`), utiliser le GPS (◎), ou ouvrir un favori.

Ouvrez ensuite **Réglages du site** (sa ligne de résumé montre les valeurs actuelles) et indiquez l’**altitude de la cascade** et son **orientation** (N, E, S, O). Les modèles météo donnent la météo d’une case de grille, souvent plus basse que la cascade. Le plugin corrige la température à l’altitude indiquée, et ajoute le réchauffement du soleil sur cette face.

### 2. Lire le résumé

<img src="docs/screenshots/hours-fr.png" alt="Bande heure par heure avec le détail d’une heure touchée" width="420" align="right">

- **Verdict**, en haut : l’anneau du score glace, son niveau, le type de glace probable, le créneau conseillé et le score météo. Les raisons de renoncer ou d’être prudent (pluie sur la glace, nuit au-dessus de 0 °C…) sont listées juste dessous.
- **Glace** (0–100) : y a-t-il de la glace, et tient-elle ? Combine la formation, la conservation et le risque de dégel sur les dernières semaines et les prochains jours.
- **Météo** (0–100) : la journée elle-même est-elle agréable et sûre pour grimper (pluie, neige, vent, froid, glace qui coule) ?
- **🕘 Heure par heure :** un carré de couleur par heure de jour. Vert = idéal, orange = limite, rouge = à éviter. Le créneau conseillé est écrit au-dessus, par exemple `Créneau 14 h – 17 h`.
- **Touchez une heure** pour savoir pourquoi elle a cette couleur : sa température, la pluie, la neige, le vent, les nuages, si ça refroidit ou se réchauffe, et toutes les raisons, la pire d’abord.
- **Aujourd’hui / Demain :** chaque bouton montre le score glace du jour ; il bascule tous les scores sur l’autre jour. Le soir, le plugin s’ouvre directement sur demain.

<br clear="right">

### 3. Les cartes détaillées

La carte du verdict reste en haut. Sous les favoris, les autres cartes sont rangées dans des **onglets** (Aperçu, Glace, Météo, Neige, Modèles), pour garder le panneau court. Chaque carte a un bouton ⓘ qui l’explique avec les chiffres du lieu :

| Où | Carte | Ce qu’elle dit |
|---|---|---|
| En haut | Potentiel glaciaire météo | Le verdict : score glace, ses trois parties (formation, conservation, risque de dégel), type de glace, créneau, avertissements |
| Aperçu | Conditions du jour | Chaque facteur météo du jour, avec ses points |
| Aperçu | Conseils | Que faire avec ce type de glace, points d’attention, vérifications sur place |
| Glace | Type de glace probable | 14 types (sorbet, glace lavée, cassante, gel/dégel…), avec leur courbe de température habituelle |
| Glace | Terminologie : couleur de la glace | Ce que veut dire en général une glace bleue, blanche, transparente ou sale |
| Météo | Température à 2 m | Historique et prévision heure par heure, avec la ligne 0 °C |
| Météo | Jour par jour | Min / max, pluie, neige et vent par jour, passés et à venir |
| Neige | Risque d’avalanche (indicateur météo) | Un indicateur météo de 1 à 4, avec le lien vers le bulletin officiel |
| Modèles | Comparaison des modèles | Les mêmes scores avec d’autres modèles météo. Des scores proches = prévision fiable ; un grand écart = incertain, souvent autour de 0 °C |

<img src="docs/screenshots/windy-tabs.png" alt="L’onglet Météo : courbe de température à 2 m" width="300">

### 4. Cascades favorites

Touchez **☆ Ajouter** pour enregistrer le lieu avec son altitude et son orientation. Les favoris sont synchronisés avec votre compte Windy, **classés du meilleur au moins bon** pour le jour choisi, et les 5 meilleurs sont affichés d’abord (« Voir les N autres » pour la suite).

Le plugin est livré avec les cascades de **Cogne** (Italie) cotées WI2 à WI4, regroupées par secteur, avec la liste des cascades de chaque secteur.

### 5. Carte des scores

Cochez **Couche carte : score glace** (sur téléphone : **🗺️ Carte des scores**), puis **Analyser cette zone**. Le plugin colore la carte visible selon le score glace, plus finement quand vous zoomez. Il ne recharge jamais tout seul quand vous déplacez la carte : appuyez à nouveau sur **Analyser cette zone**. Cela limite le nombre de requêtes météo.

<img src="docs/screenshots/map-layer-fr.png" alt="Carte des scores sur une région" width="560">

### 6. Sur téléphone

| Petit | Toucher une heure | Plein écran |
|---|---|---|
| <img src="docs/screenshots/phone-small-fr.png" width="200" alt="Petite vue"> | <img src="docs/screenshots/phone-hour-fr.png" width="200" alt="Détail d’une heure"> | <img src="docs/screenshots/phone-full-fr.png" width="200" alt="Plein écran"> |

- **Petit** (en bas, la carte reste utilisable) : lieu, Aujourd’hui / Demain avec leur score, la ligne du verdict (score, niveau, créneau, météo), heure par heure. Touchez la carte pour changer de lieu.
- **⌃ Agrandir** affiche toutes les cartes ; **⌄ Réduire** revient en petit.
- **📍 Choisir sur la carte** (en plein écran) : la fenêtre se réduit, vous touchez la carte, et elle se rouvre sur ce lieu.
- **🗺️ Carte des scores** : la couche carte, pendant que la fenêtre est petite.
- **✕** ferme le plugin.

## Lire les scores

| Score | Couleur | Signification |
|---|---|---|
| 75–100 | 🟩 vert | Favorable |
| 50–74 | 🟨 jaune | Plutôt favorable |
| 25–49 | 🟧 orange | Défavorable |
| 0–24 | 🟥 rouge | Très défavorable |

Heures : 🟩 **idéal** de −10 à +0,5 °C sans pluie · 🟧 **limite** (jusqu’à +3 °C, sous −10 °C, vent dès 30 km/h, chutes de neige, plein soleil sur une glace proche de 0 °C) · 🟥 **à éviter** (pluie, plus de +3 °C, vent dès 50 km/h, refroidissement de 2 °C par heure ou plus).

## Partager, coût et limites

- **Pour partager le plugin**, envoyez l’adresse d’installation indiquée en haut de cette page. C’est tout.
- **Gratuit, sans clé.** La météo vient d’[Open-Meteo](https://open-meteo.com), gratuit pour un usage non commercial. Chaque téléphone ou ordinateur interroge Open-Meteo directement : ses limites (600 requêtes par minute, 10 000 par jour) comptent par connexion internet, chaque utilisateur a donc les siennes.
- **Si la limite est atteinte** (« Limite de requêtes Open-Meteo atteinte »), le plugin patiente et réessaie tout seul. Les résultats déjà chargés restent 30 minutes en cache sur l’appareil.
- **Clé API facultative :** avec un forfait payant Open-Meteo, collez votre clé dans la carte **🔑 Clé API Open-Meteo** en bas du panneau. Elle reste sur cet appareil et n’est envoyée qu’à Open-Meteo.

## Pour les développeurs

### Prérequis

- Node.js 18 ou plus récent, et npm.
- Un compte Windy, pour essayer le plugin dans le mode développeur de Windy.

### Démarrage rapide

```bash
git clone https://github.com/Julien-Gustin/windy-plugin-ice-conditions.git
cd windy-plugin-ice-conditions
npm install
npm start          # serveur de dev sur https://localhost:9999, recompile à chaque sauvegarde
```

Pour l’essayer dans Windy :

1. Pendant que `npm start` tourne, ouvrez une fois <https://localhost:9999/plugin.min.js> et acceptez le certificat auto-signé.
2. Ouvrez <https://www.windy.com/developer-mode> dans le même navigateur et chargez le plugin depuis cette adresse.
3. Cliquez sur la carte.

### Commandes

| Commande | Ce qu’elle fait |
|---|---|
| `npm start` | Serveur de dev, recompile à chaque sauvegarde |
| `npm test` | Tests unitaires (vitest) |
| `npm run check` | TypeScript et svelte-check, doit afficher 0 erreur |
| `npm run format` | Met en forme le code (prettier) |
| `npm run build` | Construit `dist/plugin.min.js` |
| `npm run publish:windy` | Publie une nouvelle version (voir [plus bas](#publier-une-nouvelle-version)) |

### Organisation du code

Le plugin est écrit en **Svelte 4 + TypeScript**, compilé avec rollup à partir du [modèle officiel de plugin Windy](https://docs.windy-plugins.com). Les calculs météo sont séparés de l’affichage : `scoring/` ne contient que des fonctions pures, sans DOM, faciles à tester.

```mermaid
flowchart LR
    A[Clic sur la carte<br>recherche, GPS, favori] --> B[weather/<br>client Open-Meteo<br>cache, nouveaux essais, choix du modèle]
    B --> C[site/<br>correction à la cascade<br>altitude, soleil sur la face]
    C --> D[scoring/<br>fonctions pures<br>scores, type de glace, meilleures heures]
    D --> E[ui/components/<br>cartes Svelte]
    D --> F[map/<br>couche carte des scores]
```

```
src/
  plugin.svelte          Point d’entrée : intégration Windy (clics, marqueur, URL, couche) et état de l’appli
  pluginConfig.ts        Nom, version, icône, option « privé » du plugin
  weather/               Client Open-Meteo (cache, nouveaux essais, lots, clé API facultative) et recherche de lieu
  site/                  Correction de température à la cascade : altitude (gradient) et soleil selon l’orientation
  scoring/               Fonctions pures, sans DOM :
    scoring-config.ts      tous les seuils et poids, documentés (commencez ici pour régler le modèle)
    ice-scoring.ts         formation, conservation, risque de dégel, type de glace, score global
    best-window.ts         note de chaque heure et créneau conseillé
    today.ts compare.ts decision.ts avalanche.ts days.ts cooling.ts report.ts
  storage/               Favoris (localStorage + compte Windy), favoris de Cogne fournis, clé API
  map/                   Grille, image lissée et calque Leaflet de la carte des scores
  ui/                    Cartes Svelte (components/) et petites fonctions pures
  i18n/                  fr.ts et en.ts, typés par types.ts : un texte manquant est une erreur de compilation
  utils/                 Séries temporelles, températures, caches
tests/                   Tests unitaires (scores, cache, client, favoris…)
scripts/                 publish.sh, release-notes.mjs
```

### Bon à savoir

- **Les scores utilisent des fenêtres d’analyse fixes** (30 jours de moyennes journalières pour la formation, 7 jours d’historique et 3 jours de prévision pour le reste). Les jours choisis pour le graphique ne changent que l’affichage.
- **Régler le modèle :** tous les seuils sont dans `src/scoring/scoring-config.ts`, avec leur source ou leur justification. Modifiez-les là, puis lancez `npm test`.
- **Textes :** ajoutez ou modifiez un texte dans `src/i18n/types.ts`, puis dans `fr.ts` et `en.ts`. `npm run check` indique ce qui manque.
- **Affichage téléphone :** le conteneur téléphone de Windy est petit et coupe son contenu. L’action de `src/ui/float-sheet.ts` déplace le plugin dans `<body>`, en fenêtre fixée en bas de l’écran, et remet tout en place à la fermeture.
- **Noms de classes CSS :** la feuille de style de Windy est globale et s’applique à des noms courants. Par exemple `.window` est caché et `.card` reçoit une couleur de texte. Les classes en conflit sont préfixées `icx-` (par exemple `icx-card`, `icx-hours`). Préférez des noms précis pour les nouvelles.
- **LESS fait des calculs :** `grid-column: 1 / -1` devient `-1` à la compilation. Écrivez `span 2` (ou échappez avec `~'1 / -1'`).
- **Budget de requêtes :** Open-Meteo limite les requêtes par minute et par jour. Les prévisions restent 30 minutes en cache sur l’appareil, la carte des scores n’est calculée qu’à la demande (64 points au plus, envoyés par lots), et une erreur de limite réessaie toute seule après une minute.

## Publier une nouvelle version

Chaque envoi à Windy est une nouvelle version avec sa propre adresse d’installation. Le numéro de version doit augmenter à chaque fois.

**Depuis votre ordinateur :**

1. Créez une clé API Windy sur <https://api.windy.com/keys>.
2. Mettez-la dans un fichier `.secret-api-key.sh` à la racine du projet, ignoré par git :
   ```bash
   export WINDY_API_KEY=votre-clé
   ```
3. Lancez :
   ```bash
   npm run publish:windy          # ou DRY_RUN=1 npm run publish:windy pour essayer sans envoyer
   ```

Le script :
- augmente la version (1.0.22 → 1.0.23) dans `package.json` et `pluginConfig.ts` ;
- lance les vérifications, les tests et la compilation, puis envoie le plugin ;
- met à jour le bloc « dernière version publiée » en haut des deux README et `CHANGELOG.md` ;
- enregistre le tout dans un commit, ajoute le tag `v1.0.23`, et affiche l’adresse d’installation.

Ensuite, envoyez sur GitHub : `git push --follow-tags`.

**Depuis GitHub :** ajoutez la clé comme secret du dépôt `WINDY_API_KEY` (Settings → Secrets and variables → Actions), augmentez la version dans `package.json` et `src/pluginConfig.ts`, et lancez l’action **publish-plugin** depuis l’onglet Actions.

**Galerie publique :** le plugin est public (`private: false` dans `src/pluginConfig.ts`) et a été proposé dans le fil du forum Windy [List of finished Windy plugins](https://community.windy.com/topic/31066/list-of-finished-windy-plugins-v42), comme le demande le [guide de publication de Windy](https://docs.windy-plugins.com/getting-started/publishing-plugin.html). Pour une mise à jour, publiez comme d’habitude, puis postez la nouvelle adresse dans ce fil. Avant la validation, l’adresse d’installation en haut de cette page reste le moyen de l’obtenir.

## Comment les scores sont calculés

**Formation (0–100).** La glace de cascade grossit avec le cumul de températures négatives depuis le début de la saison, le « potentiel de gel » ([Montagnat et al. 2010, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/waterfall-ice-formation-structure-and-evolution/40B6A986541E1A24626192F68A5EED2F)). La croissance est rapide au début, puis ralentit quand la glace isole l’eau de l’air ([Gauthier et al. 2013, J. Glaciol.](https://www.cambridge.org/core/journals/journal-of-glaciology/article/ice-cascade-growth-and-decay-a-thermodynamic-approach/271F447D2A799666FAE9A272ECC3D58F)). L’épaisseur croît comme √(degrés-jours de gel), selon la [loi de Stefan](https://en.wikipedia.org/wiki/Stefan%27s_equation). Le score se compose de :
- **60 points :** √(potentiel de gel net sur 30 jours ÷ 150 °C·jour). Les jours de gel ajoutent leurs degrés, les jours chauds retirent les leurs.
- **30 points :** jours de gel consécutifs, au maximum à partir de 5.
- **10 points :** nuits claires, calmes et froides. Le rayonnement refroidit la glace sous la température de l’air (Lacrux, P. von Känel).

**Conservation.** Modèle de fonte par degrés-jours ([Hock 2003, J. Hydrol. 282](https://doi.org/10.1016/S0022-1694(03)00257-9)) : la fonte est proportionnelle aux degrés-jours positifs (DJP). Score = 100 · exp(−DJP d’aujourd’hui et des 3 prochains jours ÷ 2 °C·jour). Une journée à +1 °C au plus compte à peine ; un long dégel fait tomber le score à 0.

**Risque de dégel.** 100 · (1 − exp(−DJP des 2 derniers jours et de demain ÷ 2 °C·jour)). Certains types de glace imposent un minimum.

**Score glace global.** 0,35 × formation + 0,35 × conservation + 0,30 × (100 − risque de dégel), puis ajusté :
- **Type de glace :** un refroidissement brutal le limite à 40, un froid intense retire 10, un refroidissement progressif retire 8, un sorbet est limité à 75, l’absence de glace à 5.
- **Aide à la décision :** l’organigramme « Should you go ice climbing? » (D. DeBruin, 2023). Un cas « renoncer » limite le score à 20, un cas conditionnel à 45, et chaque point à considérer retire 5. Jours chauds = maximum au-dessus de +3 °C (un jour sorbet vers +1 °C est toléré) ; cassante = maximum sous −10 °C (Weiss et al. 2011). La confiance n’est affichée que sous 90 %.

**Correction à la cascade.** La température de la case météo est ramenée à l’altitude de la cascade avec le gradient standard (−0,65 °C par 100 m) ; pluie et neige sont recalculées si cela fait passer 0 °C. Sur les faces E, S et O, les heures de jour ensoleillées (est : matin, ouest : après-midi, sud : midi) reçoivent +2 à +3 °C × (1 − nébulosité).

**Météo du jour.** Sur les heures de jour : 100 moins des pénalités pour la pluie, les chutes de neige, le vent (Beaufort 6 et 8), le refroidissement éolien (indice d’Environnement Canada ; gelures en 10–30 min dès −28 °C), les températures positives (glace qui coule) et un ciel couvert.

**Heure par heure.** Chaque heure de jour, sur les températures corrigées. Une glace stable autour de 0 °C est ductile et agréable ; elle devient cassante sous −10 °C ([Weiss et al. 2011, J. Glaciol. 57(203)](https://www.cambridge.org/core/product/BA97B8E2B265C97A5EE9531506CE4F58/core-reader)) ; le soleil direct fait fondre la surface (Gauthier et al. 2013). Les seuils sont dans [Lire les scores](#lire-les-scores). Le créneau conseillé est la plus longue suite d’heures idéales (2 h ou plus), sinon d’heures limites. Les seuils de vent, de neige et de soleil sont pratiques, pas tirés d’une étude.

**Refroidissement.** Weiss et al. 2011 relient les effondrements de cascades aux basses températures (sous −10 °C) et aux refroidissements brutaux de « plusieurs °C par heure pendant plusieurs heures ». Brutal : 10 °C ou plus en 6 h, ou une baisse de 10 °C de la moyenne sur 24 h en un jour, sans dégel ensuite. Progressif : 8 °C ou plus sur 2 à 6 jours, jusqu’à −8 °C ou moins.

**Comparaison des modèles.** Le lieu est recalculé avec ECMWF IFS, NOAA GFS ou DWD ICON. Le score glace et le score météo ont chacun leur fiabilité : écart jusqu’à 10 points = fiable, jusqu’à 25 = moyen, au-delà = incertain.

## Limites

- Les données sont modélisées (Open-Meteo), avec une résolution d’environ 1 à 13 km et une correction de terrain à 90 m. Ce ne sont pas des mesures de stations, et le microclimat d’un couloir est inconnu.
- Le gradient de température est une moyenne : en hiver, les inversions peuvent rendre les vallées plus froides que les pentes. Les gains dus au soleil sont des estimations.
- La calibration à 150 °C·jour et la plupart des seuils sont des heuristiques, non validées par des observations de terrain.
- La hauteur de neige manque pour certains modèles (affichée n/d). L’indicateur d’avalanche n’est pas le bulletin officiel.

## Crédits et licence

- Code : licence MIT.
- Données météo : [Open-Meteo](https://open-meteo.com), CC BY 4.0.
- Cascades de Cogne : cartes de [iceclimbingcogne.com](https://www.iceclimbingcogne.com) et [camptocamp.org](https://www.camptocamp.org/waypoints/717317).
- Fonds des captures : © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright).
