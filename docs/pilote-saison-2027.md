# Sorties pilotes et lancement public 2027

## Calendrier proposé le 29 novembre 2026

L'échéance produit est le 1er janvier sur les deux stores. Les créneaux ci-dessous sont proposés en heure de Guadeloupe. La capacité humaine, les sorties de groupes et les droits de soumission restent à confirmer. La base de départ est le commit [49ccc62](https://github.com/macojaune/omasla/commit/49ccc621e45528540a0c70f97c90998896458c05) sur `develop`. Le SHA de la candidate sera relevé au gel.

| Fenêtre | Travail et condition de sortie |
| --- | --- |
| 30 novembre – 3 décembre | Confirmer les deux téléphones, leurs OS, un membre habilité, un modérateur et un créneau. Vérifier qui peut installer les builds internes et qui peut soumettre chaque app. |
| 4–6 décembre | Première boucle en DEV. Installer le même commit sur les deux appareils, faire diffuser l’iPhone puis l’Android, vérifier depuis le téléphone opposé et consigner les mesures ci-dessous. |
| 7–11 décembre | Bêta sur une sortie confirmée. Rejouer le parcours en réseau dégradé et la modération. Reproduire chaque incident sur le build identifié avant de changer un seuil. |
| 12–14 décembre | Gel proposé après réussite des deux sens de diffusion et correction des défauts bloquants. Figer le SHA, les builds, les paramètres testés et les dossiers de confidentialité. Sinon, différer le gel et réévaluer la date publique. |
| 15–17 décembre | Fenêtre proposée pour les soumissions après validation humaine du pilote, confirmation des accès et autorisation de livraison. Consigner séparément l’état de chaque store. |
| 18–28 décembre | Marge réservée aux retours de revue, aux corrections et à une nouvelle soumission si nécessaire. Le délai de revue reste externe. |
| 29–31 décembre | Décision de lancement avec les responsables nommés. Vérifier une installation depuis chaque store et le parcours sur le service public après autorisation. Si une plateforme manque, signaler l’écart à l’objectif des deux stores. |

**Capacité et accès connus.** Le projet Expo configuré est `@marvinldotcom/omasla-app`, application `com.marvinl.omasla` sur les deux OS. Le profil interne `preview` cible les appareils physiques. Le profil iOS `simulator` sert aux essais sur Mac. Le 29 novembre, T3 liste le simulateur O Mas La iPhone 17 et aucun Android. Aucun téléphone physique, binôme, créneau ni droit App Store Connect/Play Console n’a été confirmé pour ce pilote. Le test iOS du break et du retour en marche figure dans [MAR-466](https://linear.app/marvinl/issue/MAR-466).

## Préparer une sortie

Dans [MAR-355](https://linear.app/marvinl/issue/MAR-355), consigner le groupe volontaire, son accord, le contact joignable par la permanence, le créneau et sa confirmation. Conserver les coordonnées personnelles dans le canal privé convenu. La présence d’un groupe dans l’annuaire ne vaut pas accord pour une sortie. Nommer la personne qui maintient l’annuaire et celle qui peut accorder l’habilitation du groupe.

Pour [MAR-361](https://linear.app/marvinl/issue/MAR-361), remplir une ligne par sens avec les **mesures observées**. Joindre la référence du build interne pour chaque OS, le SHA, l’environnement, les réglages actifs de la session et la version du système. Étiqueter toute simulation.

| Émetteur → spectateur | Groupe et créneau confirmé | Appareils / builds | Délais acquisition → réception → affichage | Durée verrouillée, batterie avant/après, réseau | Faux arrêts / incidents |
| --- | --- | --- | --- | --- | --- |
| iPhone → Android | À confirmer | | | | |
| Android → iPhone | À confirmer | | | | |

1. Sur le spectateur anonyme, ouvrir carte, annuaire et fiche avant toute autorisation GPS. Vérifier le cas d’un groupe sans point. Sur l’autre téléphone, se connecter avec le membre habilité et démarrer le suivi en DEV.
2. Relever l’heure du premier point et celle de son affichage. Marcher écran verrouillé, puis rouvrir. Déclarer un break à l’arrêt, contrôler la fiche sur le spectateur, puis parcourir plus de 150 m et vérifier le retour en marche. Tester la pause et sa fin manuelle.
3. Couper temporairement le réseau de l’émetteur. Observer le vieillissement du point sur le spectateur et sa disparition au seuil indiqué. Sur un spectateur hors ligne, vérifier que la déclaration est bloquée et qu’aucun envoi ne part à la reconnexion.
4. Faire une passation entre deux membres habilités et vérifier que seul le nouveau téléphone alimente la session. Révoquer ou arrêter depuis la permanence, reconnecter l’ancien appareil et vérifier que les points tardifs sont refusés.
5. Avec des paramètres de test consignés en DEV, exercer durée, rayon et vitesse avec avertissement. Vérifier la raison affichée et le sort d’une observation hors live avant et après l’arrêt. Remettre les réglages DEV à leur valeur initiale, arrêter les sessions d’essai et consigner les résultats pour chaque sens.

## Pendant la permanence

Dans [la console DEV](https://dev-omasla.marvinl.com/admin), utiliser le compte de permanence habilité. Vérifier le domaine, le groupe, l’heure et l’identifiant de la session avant toute intervention.

| Situation | Intervention et vérification |
| --- | --- |
| Position ancienne ou réseau perdu | Comparer l’âge du dernier point aux réglages de fraîcheur. Vérifier si le live reste ouvert. Un spectateur peut voir disparaître le repère alors que les déclarations restent bloquées. |
| Arrêt demandé | Sélectionner le live du bon groupe, choisir **Arrêter le live** et confirmer. Vérifier la fin dans **Derniers événements**, puis le refus d’un point tardif. En l’absence de réseau sur l’émetteur, vérifier l’arrêt du capteur au retour de la connexion. |
| Observation publique erronée | Dans **Observations du public**, identifier le groupe et l’heure, choisir **Retirer l’observation** et vérifier le retrait sur la fiche publique. |
| Relais ou retrait d’accès | Pour un relais voulu, suivre la passation depuis l’app et vérifier le changement d’émetteur. Pour une habilitation à retirer, utiliser **Habilitations** et confirmer le compte et le groupe. Vérifier l’arrêt du live concerné et le refus d’un nouveau démarrage. |
| Arrêt automatique inattendu | Lire la raison dans **Derniers événements**. Relever les paramètres appliqués à la session, la chronologie des points et avertissements. Les modifications des seuils d’arrêt dans **Réglages du suivi** concernent les prochains lives. |
| Incident de version | Consigner environnement, SHA, build, OS, heure et action reproductible. Rouvrir le dernier build interne éprouvé contre DEV pour comparer. Suspendre l’élargissement du pilote si l’erreur touche le refus de droits, le GPS ou l’arrêt. Une restauration serveur ou de données exige un point de retour identifié et une décision du responsable. |

Pour chaque sortie, inscrire dans [MAR-363](https://linear.app/marvinl/issue/MAR-363) le nom de la permanence, le créneau, le canal de support et la personne qui décide de suspendre ou de reprendre. Après la sortie, joindre les mesures, interventions et défauts au bilan, avec un responsable pour la reprise. La décision de gel dans [MAR-362](https://linear.app/marvinl/issue/MAR-362) dépend des résultats terrain, des dossiers stores et de la capacité de correction confirmée.
