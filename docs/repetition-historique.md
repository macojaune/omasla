# Répétition de l’historique et bascule des anciens clients

## Ce que la répétition a établi

Le 29 novembre 2026, une instance Convex isolée sur la boucle locale a reçu un extrait archivé de 8 000 positions de 2026. Les 38 références de groupe correspondent au catalogue. Le lot contient 7 860 points de l’app et 140 ajouts web. Les points de l’app font référence à quatre identifiants historiques de contributeur. Deux de ces quatre identifiants existent dans le snapshot de janvier utilisé pour la répétition. Les deux autres références restent sans document utilisateur connu.

La base de départ contenait les 38 groupes et les deux documents utilisateurs disponibles, réduits à leur identifiant et leur date de création d’origine. Aucun jeton push n’a été importé. Chaque position a conservé son identifiant, ses relations, ses coordonnées, sa provenance et son heure de réception historique (`_creationTime`). Aucune des 8 000 lignes ne possède de date d’acquisition GPS. Le contrôle après import a comparé chaque document aux champs de la source. Le nouveau plan d’import comptait zéro insertion. Une position du même identifiant mais aux coordonnées différentes a interrompu la préparation avant la création du fichier à importer.

Les six fonctions de la branche historique `feat/opendata-stats-page` au commit `757b7d1` ont tourné sur cette base. Les résultats correspondent à un calcul indépendant sur l’extrait source : synthèse, dix premiers groupes, vingt cellules les plus fréquentées, répartition horaire, activité par jour et créations de groupes par jour. « Contributeurs distincts » compte quatre valeurs historiques de `owner`. Le nombre de comptes et le nombre d’habilitations sont restés à zéro. Ces fonctions alimentaient les prototypes `/opendata` et `/opendata1`. Leur présence sur cette branche ne détermine pas qui peut consulter ces statistiques en 2027.

Le client historique anonyme qui appelle `positions.sendPosition` a reçu `AUTH_REQUIRED` avec le backend actuel. La restauration du snapshot de départ a supprimé les 8 000 positions et restitué tous les champs et identifiants des 38 groupes et des deux utilisateurs. Après réinstallation locale des fonctions historiques de `main` au commit `c0c3249`, le même appel a accepté un point synthétique. Une dernière restauration a retiré ce point et rendu à la base son contenu initial.

Le snapshot plus ancien contient 34 groupes, 315 documents utilisateurs et 317 799 positions de 2025. Un contrôle en lecture seule y a compté **282 positions et 45 utilisateurs dont le groupe référencé est déjà absent**, et zéro position ayant un propriétaire référencé absent. Ce snapshot et l’extrait 2026 couvrent des périodes distinctes. L’exhaustivité de leur réunion reste inconnue.

## Refaire le contrôle

Réserver une base Convex locale jetable. Utiliser le schéma du commit candidat, un issuer de test et un fichier d’environnement explicite dont `CONVEX_SELF_HOSTED_URL` pointe vers `http://127.0.0.1:<port>`. Les chemins ci-dessous désignent des fichiers privés hors Git dans un répertoire créé avec `umask 077`.

1. Identifier la date et la provenance de chaque source. Inventorier les identifiants, les dates disponibles et les références manquantes. Charger dans la base isolée le catalogue et les documents utilisateurs nécessaires, avec leurs identifiants d’origine quand ils existent. Omettre les jetons push. Conserver les correspondances de groupes dans le format du [script catalogue](../packages/convex/scripts/rehearse-catalog.py). Sur une base qui conserve les IDs des groupes source, chaque paire utilise le même ID des deux côtés. Le lot de positions suppose que les IDs des tables positions et users appartiennent au même espace historique. Si des identifiants utilisateurs ont été réalloués, arrêter ici et résoudre leur correspondance.
2. Arrêter les autres écrivains. Depuis le projet Convex local, exporter la base et préparer le delta. Le script valide les groupes, les coordonnées et les doublons, refuse une collision sur une position existante et compte les identifiants de propriétaires absents. Un groupe absent interrompt le calcul. Garder les cas orphelins en quarantaine pour décision sans les rattacher à un autre groupe.
3. Relire le décompte. Laisser les champs inconnus absents. Pour une répétition isolée, consigner les propriétaires non résolus avant de continuer. Toute modification de source, de mapping ou de destination impose de préparer un nouveau delta.

```sh
convex export --env-file "$LOCAL_ENV" --path "$QA/before.zip"
python3 "$SCRIPTS/plan-legacy-positions.py" "$SOURCE/positions.jsonl" "$QA/before.zip" "$QA/group-map.json" --output "$QA/missing.jsonl"
convex import --env-file "$LOCAL_ENV" --append --table positions "$QA/missing.jsonl"
convex export --env-file "$LOCAL_ENV" --path "$QA/after.zip"
python3 "$SCRIPTS/plan-legacy-positions.py" "$SOURCE/positions.jsonl" "$QA/after.zip" "$QA/group-map.json"
```

4. Le dernier appel doit indiquer zéro insertion. Vérifier qu’aucun compte, aucune session et aucune habilitation n’ont été créés. Pour la comparaison des statistiques, utiliser une base contenant uniquement les groupes du mapping et les positions de l’extrait. Placer temporairement `git show 757b7d1:packages/convex/convex/stats.ts` dans le fichier `convex/stats.ts` de la **copie de travail jetable**, puis y compiler les fonctions avec `convex dev --once --env-file "$LOCAL_ENV"`. Lancer les six appels.

```sh
node "$SCRIPTS/verify-legacy-stats.mjs" "$SOURCE/positions.jsonl" "$QA/group-map.json" "$LOCAL_URL"
```

5. Restaurer `before.zip` sur cette instance jetable avec `convex import --env-file "$LOCAL_ENV" --replace-all --yes "$QA/before.zip"`. Exporter à nouveau. Comparer les documents de chaque table par identifiant, contenus et dates compris. Dans cette copie, réinstaller le backend de la version précédente, vérifier la reprise d’une écriture synthétique, puis restaurer de nouveau le snapshot et comparer son contenu. Arrêter la base, supprimer les copies temporaires sensibles et conserver le bilan agrégé avec les versions utilisées.

## Bascule et retour arrière

| Étape | Contrôle à enregistrer |
| --- | --- |
| Avant la fenêtre | Valider les règles de conservation et d’accès de MAR-352, la période à reprendre et le traitement des références absentes. Identifier les consommateurs statistiques à maintenir, leurs versions et leurs droits. Relever les versions des clients actifs, de l’API, du backend et des mécanismes de mise à jour. Vérifier que le binaire de remplacement et le retour à la version précédente sont disponibles. |
| Gel des écritures | Dans la fenêtre autorisée, suspendre la contribution, terminer les directs avec leurs émetteurs et vérifier l’absence de nouveaux points. Relever la dernière écriture acceptée. Capturer la base complète, les versions servies et la configuration de restauration. Vérifier l’intégrité de la sauvegarde dans une destination isolée. |
| Migration coordonnée | Appliquer le même plan répété sur la source figée. Réconcilier comptages, IDs et relations. Comparer les six statistiques privées. Vérifier le refus des anciennes écritures anonymes, la lecture publique, la connexion du nouveau client et les autorisations. Un écart inexpliqué maintient le gel. |
| Réouverture | Confirmer les versions réellement servies. Vérifier un ajout daté et une diffusion avec un membre autorisé. Distinguer les points postérieurs au gel dans le journal de migration et surveiller les refus des anciens clients. |
| Rétablissement | Avant réouverture, revenir ensemble aux versions précédentes et à la sauvegarde gelée, puis comparer les comptages et identifiants et contrôler les parcours correspondants. Après réouverture, suspendre à nouveau les écritures, exporter les nouvelles données et établir leur réconciliation avant toute restauration. Une restauration brute écraserait les ajouts reçus entre-temps. |

La fenêtre, la politique d’accès et la décision sur les données orphelines appartiennent au responsable du projet. La répétition porte sur l’échantillon 2026. Elle ne couvre ni la migration intégrale du snapshot 2025, ni une exécution de bascule en production.
