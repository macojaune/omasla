# Archives historiques d’Omasla

Les archives servent aux statistiques et à la modélisation. Conserver chaque version disponible d’un document, son identifiant, ses références et son heure d’enregistrement. Une référence absente reçoit un indicateur explicite. L’heure de réception historique ne permet pas de déduire l’heure du relevé GPS.

## Ce que contiennent les sources

| Source                                       | Groupes | Anciens utilisateurs | Positions |
| -------------------------------------------- | ------: | -------------------: | --------: |
| Export Convex du 4 janvier 2026, saison 2025 |      34 |                  315 |   317 799 |
| Extrait JSONL de la saison 2026              |      38 |        Table absente |     8 000 |

Dans l’export 2025, 282 positions et 45 fiches utilisateur citent un groupe dont la fiche manque dans les deux archives. Dans l’extrait 2026, quatre identifiants de contributeur apparaissent sans table utilisateur. Deux correspondent exactement à un identifiant de 2025. Pour les deux autres, 147 positions gardent leur référence sans fiche de contributeur connue. La couverture totale des saisons est inconnue.

Les 34 groupes du premier export réapparaissent dans le second. Treize documents ont changé entre les deux archives. Conserver les deux versions permet de distinguer une évolution de titre ou d’état d’un nouveau groupe.

La répétition intégrale a comparé les 326 186 lignes aux originaux, octet par octet, et vérifié les indicateurs de chaque ligne. Les six statistiques concordent pour chaque source et pour leur réunion. Sur les 325 799 positions distinctes, 325 656 proviennent de l’app et 143 du web. Aucune ne contient de date de relevé GPS. Les dix identifiants historiques de contributeur distincts sont comptés pour les statistiques.

## Stockage et accès

`legacyArchiveBatches` conserve les lignes JSONL et leurs indicateurs dans des lots ordonnés par source et table. `legacyArchiveSources` consigne l’origine, les comptages, les empreintes et la couverture inconnue de chaque archive. `group_not_in_source` et `owner_not_in_source` décrivent la source du document. Les variantes `*_not_in_archives` décrivent l’ensemble des sources importées. `observation_time_unknown` indique un point sans heure de relevé connue.

Les statistiques se calculent sur un export privé de ces tables. Les lectures publiques, les envois de notifications et les contrôles d’habilitation continuent d’utiliser leurs tables métier. Les anciens identifiants et jetons éventuellement présents dans les lignes archivées restent confinés aux exports privés.

## Import et vérification

Préparer un répertoire de travail privé avec `umask 077`. Pour la répétition, utiliser une instance Convex jetable. Pour DEV, vérifier dans le fichier d’environnement le déploiement `dev:lovable-rhinoceros-529`. Conserver les fichiers sources originaux. Exécuter une seule opération d’import d’archives à la fois sur la destination et reprendre depuis un export frais après une interruption.

```sh
convex export --env-file "$TARGET_ENV" --path "$RUN/before.zip"
python3 "$SCRIPTS/prepare-legacy-archive.py" "$RUN/before.zip" "$RUN/delta" \
  --source snapshot-2025 "$ARCHIVE_2025" --source extrait-2026 "$ARCHIVE_2026"
```

Importer par ajout les lots manquants, puis les manifestes, avec le même fichier d’environnement. Ignorer les fichiers de delta vides. Le nouveau calcul du delta et la vérification des lignes se font sur un nouvel export.

```sh
for table in legacyArchiveBatches legacyArchiveSources; do
  file="$RUN/delta/$table.jsonl"
  if [ -s "$file" ]; then
    convex import --env-file "$TARGET_ENV" --append --table "$table" "$file" || exit 1
  fi
done
convex export --env-file "$TARGET_ENV" --path "$RUN/after.zip"
python3 "$SCRIPTS/prepare-legacy-archive.py" "$RUN/after.zip" "$RUN/repeat" \
  --source snapshot-2025 "$ARCHIVE_2025" --source extrait-2026 "$ARCHIVE_2026"
python3 "$SCRIPTS/verify-legacy-archive.py" "$RUN/after.zip" \
  --source snapshot-2025 "$ARCHIVE_2025" --source extrait-2026 "$ARCHIVE_2026"
```

Le second delta doit être vide. Contrôler également les documents métier par identifiant, les habilitations et le résultat de la carte publique. Dans l’instance jetable, restaurer la sauvegarde de départ puis vérifier chaque table avant une nouvelle répétition. Sur une base partagée, les écritures métier reçues depuis la sauvegarde doivent être préservées.

Pour analyser les six statistiques à partir du seul export, exécuter `python3 "$SCRIPTS/verify-legacy-archive.py" "$RUN/after.zip" --private-stats "$RUN/stats.json"`. Garder les exports, coordonnées et résultats détaillés dans le répertoire privé.

## Bascule et retour arrière

| Étape                | Contrôle à enregistrer                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Avant la fenêtre     | Inventorier les archives disponibles. Conserver les références absentes et les signaler selon la règle ci-dessus. Identifier les consommateurs statistiques à maintenir, leurs versions et leurs droits. Relever les versions des clients actifs, de l’API, du backend et des mécanismes de mise à jour. Vérifier que le binaire de remplacement et le retour à la version précédente sont disponibles. |
| Gel des écritures    | Dans la fenêtre autorisée, suspendre la contribution, terminer les directs avec leurs émetteurs et vérifier l’absence de nouveaux points. Relever la dernière écriture acceptée. Capturer la base complète, les versions servies et la configuration de restauration. Vérifier l’intégrité de la sauvegarde dans une destination isolée.                                                                |
| Migration coordonnée | Appliquer le même plan répété sur la source figée. Réconcilier comptages, IDs et relations. Comparer les six statistiques privées. Vérifier le refus des anciennes écritures anonymes, la lecture publique, la connexion du nouveau client et les autorisations. Un écart inexpliqué maintient le gel.                                                                                                  |
| Réouverture          | Confirmer les versions réellement servies. Vérifier un ajout daté et une diffusion avec un membre autorisé. Distinguer les points postérieurs au gel dans le journal de migration et surveiller les refus des anciens clients.                                                                                                                                                                          |
| Rétablissement       | Avant réouverture, revenir ensemble aux versions précédentes et à la sauvegarde gelée, puis comparer les comptages et identifiants et contrôler les parcours correspondants. Après réouverture, suspendre à nouveau les écritures, exporter les nouvelles données et établir leur réconciliation avant toute restauration. Une restauration brute écraserait les ajouts reçus entre-temps.              |

Une bascule de service en production demande sa propre fenêtre et son autorisation. Le contrôle de l’ancien client et de son retour arrière est décrit dans la [première répétition isolée](https://github.com/macojaune/omasla/blob/b5a77da/docs/repetition-historique.md).
