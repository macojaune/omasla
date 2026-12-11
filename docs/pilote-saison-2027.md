# Bêta Omasla et sorties pilotes de la saison 2027

## Calendrier arrêté le 11 décembre 2026

**Au 31 décembre 2026, Marvin doit pouvoir installer Omasla depuis TestFlight et le test interne Google Play.** Cette cible remplace le calendrier proposé le 29 novembre et précise les décisions du 1er décembre dans [MAR-362](https://linear.app/marvinl/issue/MAR-362). La date de lancement public reste à décider. Toutes les dates sont en heure de Guadeloupe.

| Fenêtre | Travail et condition de sortie |
| --- | --- |
| Jusqu’au 20 décembre | Sur simulateur, vérifier la carte, l’annuaire, la fiche avec et sans position, la connexion, la déclaration et les commandes de diffusion. Noter le commit de `develop`, les essais simulés et les écarts. Obtenir l’accord de Marvin sur cette version avant la passe physique. |
| Dès le 21 décembre | Installer le même commit sur l’iPhone et l’Android de Marvin. Vérifier démarrage, réseau DEV, refus GPS, autorisation « Une seule fois », diffusion écran verrouillé et arrêt dans les deux sens. Relever les modèles, versions d’OS et builds dans [MAR-418](https://linear.app/marvinl/issue/MAR-418). Filmer la démonstration Android. |
| Du 21 au 31 décembre | Après contrôle physique et accord de Marvin pour le dépôt, envoyer les builds de bêta. Relever séparément pour chaque store le numéro, la réception, la disponibilité aux testeurs et l’installation. Vérifier l’ouverture et le catalogue DEV depuis chaque installation. Un brouillon ou un traitement en attente laisse la cible incomplète. |
| Du 1er au 3 janvier 2027 | Marge de correction. Reproduire les incidents sur le binaire concerné, corriger sur `develop`, puis contrôler le nouveau build sur la piste concernée. Signaler tout retard par plateforme. |
| Premiers dimanches de janvier, les 3 et 10 | Pilote avec un ou deux groupes volontaires. Confirmer les sorties, les membres habilités et la permanence. Vérifier avant le départ que les participants peuvent installer la bêta, notamment les testeurs TestFlight externes. Remplir la grille terrain dans les deux sens. |
| 17 janvier | Geler le cœur de l’app. Noter le SHA, les deux builds, les réglages mesurés et les écarts ouverts. Marvin décide des corrections encore admissibles selon les incidents du pilote. |

**Responsabilités.** Marvin tient l’annuaire, reste administrateur principal et décide des dépôts pour MarvinL.com. Il confirme les comptes Apple et Google, les rôles, les signatures et les disponibilités de ses téléphones. Il nomme les autres personnes chargées des habilitations et de la permanence. Les participants et créneaux restent à confirmer.

Le [guide des builds](../apps/expo/docs/beta-stores.md) distingue l’installation directe sur téléphone et les deux pistes de test. Vérifier les conditions d’accès des pilotes dans le [dossier stores](dossier-stores-2027.md). Si une plateforme reste bloquée, poursuivre les contrôles possibles sur l’autre et signaler précisément la pièce manquante à Marvin.

## Préparer une sortie

Dans [MAR-355](https://linear.app/marvinl/issue/MAR-355), consigner le groupe volontaire, son accord, le contact joignable par la permanence, le créneau et sa confirmation. Conserver les coordonnées personnelles dans le canal privé convenu. La présence d’un groupe dans l’annuaire ne vaut pas accord pour une sortie. Marvin vérifie dans la console que chaque compte de diffusion est habilité pour le bon groupe.

Pour [MAR-361](https://linear.app/marvinl/issue/MAR-361), remplir une ligne par sens avec les **mesures observées**. Joindre la référence du build interne pour chaque OS, le SHA, l’environnement, les réglages actifs de la session et la version du système. Étiqueter toute simulation.

| Émetteur → spectateur | Groupe et créneau confirmé | Appareils / builds | Délais acquisition → réception → affichage | Durée verrouillée, batterie avant/après, réseau | Faux arrêts / incidents |
| --- | --- | --- | --- | --- | --- |
| iPhone → Android | À confirmer | | | | |
| Android → iPhone | À confirmer | | | | |

1. Sur le spectateur anonyme, ouvrir carte, annuaire et fiche avant toute autorisation GPS. Vérifier le cas d’un groupe sans point. Sur l’autre téléphone, se connecter avec le membre habilité et démarrer le suivi en DEV.
2. Relever l’heure du premier point et celle de son affichage. Marcher écran verrouillé, puis rouvrir. Déclarer un break à l’arrêt, contrôler la fiche sur le spectateur, puis parcourir plus de 150 m et vérifier le retour en marche comme dans [MAR-466](https://linear.app/marvinl/issue/MAR-466). Tester la pause et sa fin manuelle.
3. Couper temporairement le réseau de l’émetteur. Contrôler les réglages actifs. Avec les valeurs retenues, le repère pâlit à 5 minutes et disparaît à 20 minutes, en direct comme hors direct. Vérifier que la fiche conserve l’heure du dernier point. Sur un spectateur hors ligne, vérifier que la déclaration est bloquée et qu’aucun envoi ne part à la reconnexion.
4. Arrêter depuis l’app puis vérifier la fin du direct côté spectateur. Sur des sessions distinctes, arrêter depuis la permanence puis tester le retrait de l’habilitation. Reconnecter l’ancien appareil et vérifier que les points tardifs sont refusés.
5. Avec des paramètres de test consignés en DEV, exercer durée, rayon et vitesse avec avertissement. Vérifier la raison affichée et le sort d’une observation hors live avant et après l’arrêt. Remettre les réglages DEV à leur valeur initiale, arrêter les sessions d’essai et consigner les résultats pour chaque sens.

**Émetteurs.** La version examinée le 11 décembre permet encore de passer le relais à un autre membre. Si la commande existe dans le build testé, vérifier qu’après acceptation seul le nouveau téléphone alimente le direct. La cible de [MAR-411](https://linear.app/marvinl/issue/MAR-411) supprime la passation. La diffusion simultanée par plusieurs membres sera vérifiée ultérieurement, une fois disponible.

## Pendant la permanence

Dans [la console DEV](https://omasla-dev.marvinl.com/admin), utiliser le compte de permanence habilité. Vérifier le domaine, le groupe, l’heure et l’identifiant de la session avant toute intervention.

| Situation | Intervention et vérification |
| --- | --- |
| Position ancienne ou réseau perdu | Comparer l’âge du dernier point aux réglages de fraîcheur. Vérifier si le live reste ouvert. Un spectateur peut voir disparaître le repère alors que les déclarations restent bloquées. |
| Arrêt demandé | Sélectionner le live du bon groupe, choisir **Arrêter le live** et confirmer. Vérifier la fin dans **Derniers événements**, puis le refus d’un point tardif. En l’absence de réseau sur l’émetteur, vérifier l’arrêt du capteur au retour de la connexion. |
| Observation publique erronée | Dans **Observations du public**, identifier le groupe et l’heure, choisir **Retirer l’observation** et vérifier le retrait sur la fiche publique. |
| Retrait d’accès | Utiliser **Habilitations** et confirmer le compte et le groupe. Vérifier l’arrêt du live concerné et le refus d’un nouveau démarrage. |
| Arrêt automatique inattendu | Lire la raison dans **Derniers événements**. Relever les paramètres appliqués à la session, la chronologie des points et avertissements. Les modifications des seuils d’arrêt dans **Réglages du suivi** concernent les prochains lives. |
| Incident de version | Consigner environnement, SHA, build, OS, heure et action reproductible. Rouvrir le dernier build interne éprouvé contre DEV pour comparer. Suspendre l’élargissement du pilote si l’erreur touche le refus de droits, le GPS ou l’arrêt. Une restauration serveur ou de données exige un point de retour identifié et une décision du responsable. |

Pour chaque sortie, inscrire dans [MAR-363](https://linear.app/marvinl/issue/MAR-363) le nom de la permanence, le créneau, le canal de support et la personne qui décide de suspendre ou de reprendre. Après la sortie, joindre les mesures, interventions et défauts au bilan, avec un responsable pour la reprise. Marvin arbitre la reprise après tout incident touchant les droits, le GPS ou l’arrêt du suivi.

## Après le gel

Conserver la version de référence et rejouer les parcours touchés avant toute correction. Les nouveautés de saison suivent leur propre validation. L’ouverture au public exige une décision distincte de Marvin après bilan du pilote, correction des blocages, validation des données et des accès, et préparation des versions reliées aux services de production. Vérifier ensuite une installation publique et les parcours réels sur chaque plateforme.
