# Omasla · Le carnaval en poche

Le site donne accès à la carte depuis le premier écran et présente les usages de l’application. L’accueil reprend les contrastes d’une affiche sérigraphiée et du papier découpé. La carte laisse le plus de place possible aux rues et aux commandes utilisables à une main.

## Identité

Le nom se lit O · MAS · LA. Garder les trois lettres de MAS côte à côte. Les deux dessins vectoriels dans `public/mas` fonctionnent sans police.

- Le **carré** (`carre.svg`) sert aux icônes et aux emplacements étroits. La **bascule** (`bascule.svg`) sert au pied de page, aux en-têtes assez larges et au visuel de partage. Le composant `MasBrand` choisit selon la largeur utile du lien.
- Chaque dessin contient les groupes `o`, `mas` et `la`. La bascule possède aussi le groupe `encre` pour le décalage d’impression. Dans le site, ajuster `--omasla-o`, `--omasla-mas`, `--omasla-la` et `--omasla-encre` sur le lien. Utiliser `none` pour masquer le décalage. Dans le SVG autonome, modifier les attributs `fill` des groupes parents.
- Sur violet `#361097`, le O et le LA sont jaunes `#FFCA04`, le MAS est crème `#FFF0D0`. Sur papier, le violet et le vermillon assurent le contraste. Réserver le grain aux grandes reproductions.
- Anton sert aux grands titres, Yellowtail aux mots manuscrits et DM Sans aux textes et aux commandes. Les polices sont locales.
- Le texte encre `#1C1622` et le papier `#FDF7EB` composent l’affiche. Les actions principales utilisent le violet `#5520D9` sur papier et le jaune `#FFD136` sur fond coloré. Le vermillon `#F4441E` souligne le titre.

## Ce qui est montré

Le collage de couverture est une illustration générée pour le site. Pour les photos de défilé, privilégier les séries de Macojaune. La section « Participer » présente [MCO03907, Carnaval 2023 © Macojaune](https://macojaune.com/series/carnaval-2023?photo=/media/runs/carnaval-2023/insta_mco03907-d55f0c3209). Les deux fichiers WebP de 768 et 1 440 px sont des exports de la photo originale. Garder le profil, les bâtons et les peaux visibles au recadrage.

Les téléphones illustrent le fonctionnement de la version mobile en préparation. Leurs horaires, statuts et positions sont des exemples isolés dans `app-preview.tsx`. Le plan `pointe-a-pitre.svg` est une interprétation graphique des données OpenStreetMap du 1er octobre 2026, centrée sur la Darse et la place de la Victoire. La source locale est `docs/design/references/darse-osm-reference.geojson` du travail préparatoire `f4a40a8`. [© les contributeurs OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright).

L’annuaire et la carte utilisent le catalogue public et les règles de fraîcheur du serveur. L’adresse `/map?groupe=…` désigne la fiche, accessible même si le dernier point a expiré. Les initiales colorées sont des repères graphiques générés à partir du groupe. Elles ne constituent pas son emblème officiel.

## Carte

La feuille de styles `explorer.css` réserve l’espace du panneau, des commandes et des crédits. Le cadrage Mapbox utilise cette même surface. Sur téléphone, le panneau bas peut être agrandi, réduit ou replié. Les deux thèmes conservent les repères géographiques avec une palette propre aux routes, aux espaces verts, aux bâtiments et à l’eau.

Tester la recherche avec et sans accents, les trois filtres, une fiche sans point, un ancien passage et un direct. Vérifier la lisibilité de l’heure et de la source, la disparition de l’itinéraire à expiration, puis le préremplissage du signalement. L’ouverture de ce dernier ne doit jamais déclencher une demande de localisation.
