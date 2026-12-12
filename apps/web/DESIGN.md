# Omasla · Le défilé à la Darse

L’accueil reprend les codes d’une affiche de carnaval. Le titre pose la question
« Il est où, ton mas ? ». La recherche et le lien vers la carte y répondent dès
le premier écran. Sur téléphone, la Darse passe sous la recherche.

## Le signe et le nom

Le masque souriant forme la pointe d’un repère. Trois plumes et un léger angle
lui donnent son mouvement. Le lettrage est dessiné en courbes, sans dépendance
à une police. Les sources SVG se trouvent dans `public/mas`.

- Sur fond crème, utiliser `logotype-jour.svg` ou `signe.svg`.
- Sur fond encre, utiliser `logotype-nuit.svg` ou `signe-nuit.svg`.
- À petite taille, garder le masque seul. Conserver ses proportions et
  laisser les plumes dégagées.
- `partage.png` reprend le logo nuit pour les liens partagés.
  `apple-touch-icon.png` sert au raccourci web sur écran d’accueil.

## Couleurs et caractères

Le fond encre `#131116` et le papier `#FAF6EA` portent les textes. Le lilas
`#C6B4FF` distingue le nom du mas dans le titre et les accès à la carte.
Le rouge `#FF5034` souligne le titre et porte la flèche de recherche.
Sur fond clair, les liens utilisent le violet foncé `#5120B1`.

Anton compose les titres et les noms du bandeau. Permanent Marker sert à
l’annotation de la Darse. Les textes courants utilisent la pile système.
Les deux polices sont servies localement avec leurs licences dans `public/mas`.

## Images et données

L’illustration nocturne reprend la version avec la halle choisie le 2 octobre
2026 dans le travail initial sur la Darse (commit `f4a40a8`). Ses références
figurent dans [les crédits](public/mas/darse-image-credits.json). Les deux
vignettes du tambour et du groupe proviennent de l’illustration générée
`img_27ee6eb1fbe54f5ebfe0449751744798`.

Le tracé sur l’affiche est décoratif. La recherche et le bandeau utilisent
le catalogue public. Un lien `/map?groupe=…` désigne la fiche du groupe.
Seule la carte représente les positions et applique les règles de fraîcheur.
Une fiche reste accessible en l’absence de point récent.

Les règles de l’affiche et des pages d’information sont limitées à la surface
publique. La carte reste utilisable en mode clair et sombre. La console
privée et les applications natives conservent leurs propres interfaces.
