# Omasla · Le carnaval en poche

Le site donne accès à la carte depuis le premier écran et présente les usages de l’application. L’accueil reprend les contrastes d’une affiche sérigraphiée et du papier découpé. La carte laisse le plus de place possible aux rues et aux commandes utilisables à une main.

## Identité

Le masque forme la pointe d’un repère. Les lettres sont dessinées en courbes. Les sources SVG et les polices accompagnées de leurs licences sont dans `public/mas`.

- Sur fond crème, utiliser `logotype-jour.svg` ou `signe.svg`. Sur fond sombre, employer `logotype-nuit.svg` ou `signe-nuit.svg`. Garder les plumes dégagées.
- Anton sert aux grands titres, Yellowtail aux mots manuscrits et DM Sans aux textes et aux commandes. Les polices sont locales.
- Le texte encre `#1C1622` et le papier `#FDF7EB` composent l’affiche. Les actions principales utilisent le violet `#5520D9` sur papier et le jaune `#FFD136` sur fond coloré. Le vermillon `#F4441E` souligne le titre.

## Ce qui est montré

Le collage de couverture est une illustration générée pour le site. Pour les photos de défilé, privilégier les séries de Macojaune. La section « Participer » présente [MCO03907, Carnaval 2023 © Macojaune](https://macojaune.com/series/carnaval-2023?photo=/media/runs/carnaval-2023/insta_mco03907-d55f0c3209). Les deux fichiers WebP de 768 et 1 440 px sont des exports de la photo originale. Garder le profil, les bâtons et les peaux visibles au recadrage.

Les téléphones illustrent le fonctionnement de la version mobile en préparation. Leurs horaires, statuts et positions sont des exemples isolés dans `app-preview.tsx`. Le plan `pointe-a-pitre.svg` est une interprétation graphique des données OpenStreetMap du 1er octobre 2026, centrée sur la Darse et la place de la Victoire. La source locale est `docs/design/references/darse-osm-reference.geojson` du travail préparatoire `f4a40a8`. [© les contributeurs OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright).

L’annuaire et la carte utilisent le catalogue public et les règles de fraîcheur du serveur. L’adresse `/map?groupe=…` désigne la fiche, accessible même si le dernier point a expiré. Les initiales colorées sont des repères graphiques générés à partir du groupe. Elles ne constituent pas son emblème officiel.

## Carte

La feuille de styles `explorer.css` réserve l’espace du panneau, des commandes et des crédits. Le cadrage Mapbox utilise cette même surface. Sur téléphone, le panneau bas peut être agrandi, réduit ou replié. Les deux thèmes conservent les repères géographiques avec une palette propre aux routes, aux espaces verts, aux bâtiments et à l’eau.

Tester la recherche avec et sans accents, les trois filtres, une fiche sans point, un ancien passage et un direct. Vérifier la lisibilité de l’heure et de la source, la disparition de l’itinéraire à expiration, puis le préremplissage du signalement. L’ouverture de ce dernier ne doit jamais déclencher une demande de localisation.
