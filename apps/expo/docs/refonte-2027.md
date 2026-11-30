# Socle mobile de la refonte 2027

Socle commencé le 13 octobre 2026 dans `refonte-2027`, intégré et poussé sur `develop` au commit `012df08` le 14 octobre. Cartographie et inventaire des écrans revérifiés le 20 octobre. Ces notes décrivent l’implémentation et ses limites de vérification, pas une validation de publication. Voir aussi [la vue d’ensemble du produit](../../../docs/app-overview-2026-10-20.md).

## Cible mobile vérifiée le 29 novembre 2026

| Élément | Cible DEV |
| --- | --- |
| Application | Omasla 2.0.0, build local 1 sur les deux plateformes, identifiant `com.marvinl.omasla` |
| JavaScript | Expo 58.1.0, React Native 0.88.1, React 19.3.0, Node 22.13 minimum, pnpm 9.14.2 |
| Modules natifs | MapLibre 11.5.0, Gesture Handler 3.3.0, Reanimated 4.7.1 et Worklets 0.13.0 |
| iOS | iOS 16.4 minimum, Xcode 26.4 minimum. Le binaire simulateur inspecté utilise Xcode 26.6 et le SDK 26.5. |
| Android | Android 7 minimum. Le manifeste de l’APK arm64 indique minSdk 24, compileSdk 37 et targetSdk 36. |
| Services | API `omasla-dev.marvinl.com`, Convex `dev:lovable-rhinoceros-529`. Les profils EAS utilisent une numérotation de build distante. |

La version 58 a été intégrée dans la [PR #65](https://github.com/macojaune/omasla/pull/65). Le point de retour avant cette migration est `740570a`. Pour reproduire le socle, installer le lockfile avec pnpm, appliquer la configuration de test via `node scripts/setup-local.mjs` dans un checkout jetable, puis exécuter les étapes de la CI. Les types, le lint, les tests et l’export des trois bundles passent sur [le commit 0c53705](https://github.com/macojaune/omasla/actions/runs/46346441038). Les binaires DEV inspectés portent le code mobile de `7c300a5`, identique dans `apps/expo` à celui de `0c53705`.

Le SDK 58 prend en charge ces versions de React Native, Xcode et Android. Pour les mises à jour soumises en novembre 2026, Apple demande Xcode 26 ou ultérieur et le SDK iOS 26 ou ultérieur. Google Play demande une cible Android 36 minimum. [Matrice Expo 58](https://docs.expo.dev/versions/v58.0.0/) · [Exigences Apple](https://developer.apple.com/news/upcoming-requirements/) · [Exigences Google Play](https://developer.android.com/google/play/requirements/target-sdk).

### Accès pour le build terrain

Le projet configuré est `@marvinldotcom/omasla-app`. Sur le Mac de recette, `eas whoami` indique une session déconnectée. Le trousseau macOS indique zéro identité de signature valide. Le keystore Android local s’ouvre avec l’alias configuré et contient une clé privée. Son association à la clé d’import Play reste à vérifier. Marvin détient les accès EAS, Apple Developer et Play Console nécessaires pour vérifier les rôles, la signature de distribution et les numéros de build distants. MAR-418 nécessite également un iPhone et un Android physiques pour installer un build interne et tester le suivi écran verrouillé.

## Historique de la migration vers le SDK 57

Le socle Expo 51 / React Native 0.74 ne pouvait pas être présenté comme une cible de publication 2027 vérifiée. L’application passe sur Expo 57 (`~57.0.28`), React Native 0.86.3 et React 19.2.3, avec les modules Expo issus de `bundledNativeModules.json`. Metro utilise le support monorepo officiel ; les anciens composants NativeWind et l’identifiant anonyme servant d’identité de suivi sont retirés. La page d’accueil du site n’est pas reprise ni modifiée par ce lot.

Les dépendances natives utilisées par Expo Router sont déclarées explicitement dans l’app : `react-native-gesture-handler ~2.32.0`, `react-native-reanimated 4.5.1` et `react-native-worklets 0.10.1`, alignées sur `expo/bundledNativeModules.json`. La première tentative de compilation native a révélé que des peers installés automatiquement pouvaient conserver d’anciennes versions malgré un export JS réussi. Ces déclarations rendent les versions choisies explicites pour l’autolinking natif ; elles ne prouvent pas à elles seules la compilation, la signature ou le fonctionnement sur appareil.

La matrice SDK 57 annonce Node 22.13 minimum, iOS 16.4 minimum / Xcode 26.4 minimum et Android API 36. Les profils EAS emploient Node 22.22.0. Le SDK est récent : compatibilité native sur appareils et validation des stores restent à établir. Les versions de développement recommandées par `expo install --check` sont Babel ^7.29.0, les types React ~19.2.4 et TypeScript ~6.0.3.

Références officielles consultées le 13 octobre 2026 :

- [Matrice Expo SDK](https://docs.expo.dev/versions/latest/)
- [Migration de SDK](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/)
- [Monorepos](https://docs.expo.dev/guides/monorepos/)
- [Carte native](https://docs.expo.dev/versions/latest/sdk/map-view/)
- [Localisation](https://docs.expo.dev/versions/latest/sdk/location/)
- [Tâches en arrière-plan](https://docs.expo.dev/versions/latest/sdk/task-manager/)
- [Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)

## Parcours et données

La liste, la recherche sans accents, les fiches, la source et l’âge des positions sont publics. Aucun compte ni accès au GPS du spectateur n’est demandé pour consulter. Les repères suivent les seuils du serveur Convex ; en absence de configuration, aucune position n’est présentée comme actuelle. Le lien « Rejoindre » ouvre un itinéraire piéton externe vers le dernier point encore visible, daté, avec avertissement que le groupe peut se déplacer.

Le cache ne contient que le catalogue public déjà reçu. Il préserve l’heure du serveur et celle de la réception, puis continue de vieillir lors des reprises hors ligne. Il ne précharge ni annuaire inexistant ni fonds cartographiques. L’absence d’un cache reste explicite. Les mutations utilisent un client HTTP authentifié après vérification réseau ; elles ne rejoignent pas la file hors ligne du client React Convex. Une déclaration n’est jamais automatiquement soumise après reconnexion.

Depuis la refonte visuelle du 14 octobre, la carte native utilise MapLibre React Native 11.5.0 et les tuiles vectorielles Plan IGN sur iOS et Android. Le style jour/nuit, les bannières et les volumes des bâtiments sont propres à Omasla. Les volumes utilisent les hauteurs positives disponibles dans `bati_surf` ; ils ne représentent ni un modèle photoréaliste ni le relief du terrain. La carte mobile active ne nécessite pas de clé Google Maps ni de jeton Mapbox. Les anciens paramètres Google présents dans la configuration ne sont pas utilisés par ce composant. Le site Next.js utilise encore Mapbox GL JS ; l’aperçu web Expo conserve les listes/fiches et un adaptateur indiquant que la carte se consulte dans l’app. Cet aperçu ne prouve pas le chargement des tuiles natives. Voir [le comparatif cartographique](../../../docs/map-options-2026-10-20.md).

Décision confirmée par Marvin le 13 octobre : déclarer un groupe hors live utilise la position actuelle du téléphone et l’heure du relevé fraîchement acquis. Le formulaire ne propose ni déplacement du point ni saisie d’heure. « Publier ma position actuelle » demande la permission au geste, puis acquiert un nouveau relevé ; la consultation publique conserve son absence de permission GPS. Un refus réversible permet de réessayer ; un refus définitif propose les réglages. Le retour des réglages ou de la connexion ne publie jamais automatiquement.

Le relevé doit dater du début de l’acquisition (tolérance d’arrondi de 1 seconde), avoir au plus 10 secondes lors de l’envoi et ne pas être dans le futur de plus de 5 secondes. L’acquisition expire après 25 secondes ; un résultat tardif n’entraîne aucun envoi. Ces limites techniques empêchent le réemploi d’un GPS ancien et ne remplacent pas les seuils de fraîcheur du catalogue ou la validation de l’heure côté serveur. Le timestamp d’acquisition est envoyé sans être remplacé par l’heure d’une reconnexion. Une perte de réseau, un passage en live, la sortie de l’écran ou un changement de compte avant l’envoi abandonnent le relevé.

Une tentative conserve uniquement son identifiant de requête pendant que l’écran reste ouvert. Si la réponse a été perdue, le geste « Réessayer » consulte le reçu authentifié avant d’acquérir un nouveau GPS. Si le reçu existe, il confirme l’enregistrement sans republier. Sinon, un nouveau relevé est acquis sous le même identifiant ; un éventuel conflit avec l’ancienne requête est résolu en relisant le reçu, sans doublon. Le reçu ne garantit pas qu’une observation ensuite retirée par la modération soit encore visible. Aucune photo, motif obligatoire ou processus de contestation du live n’est ajouté. Un groupe passé en live entre affichage et envoi est refusé côté serveur.

## Émetteur et interruptions

L’identité est une session native authentifiée. La consultation du rôle et les habilitations passent par les API serveur. Démarrage, arrêt, reprise sur le même téléphone et passation sont explicites. Une passation proposée laisse l’ancien référent actif jusqu’à acceptation ; l’ancienne génération est ensuite refusée. Aucune prise de contrôle automatique.

Le partage en arrière-plan demande les permissions au démarrage. Sur iOS, le refus « Toujours » ou un choix « Une seule fois » donne un parcours vers les Réglages. L’app n’affirme pas distinguer les choix que l’API iOS ne distingue pas. Une configuration development build est requise ; Expo Go ne constitue pas une preuve du GPS en arrière-plan.

La tâche native est enregistrée au chargement du module. Chaque point conserve son heure d’acquisition ; les lots non transmis sont abandonnés, jamais re-datés à la reconnexion. Le client vérifie session, appareil, génération et échéance avant tout envoi, le serveur vérifie l’autorité et les règles. Les transitions natives sont sérialisées : une réponse terminale d’une ancienne génération ne peut arrêter ou effacer la nouvelle.

L’arrêt manuel écrit d’abord une intention locale persistante puis arrête la tâche ciblée. Si le réseau manque, la confirmation serveur reste à réessayer explicitement. La déconnexion arrête le partage avant révocation du compte. Une session terminée côté serveur ou une habilitation retirée conduit à l’arrêt local après réception de cet état ou refus d’un point.

La vitesse est décidée côté serveur. L’avertissement retourne un identifiant temporel utilisé pour une notification locale dédupliquée, si permission accordée, avec message persistant et historique dans l’app. La fin confirmée pour sortie de zone déclenche également une notification locale, après arrêt de la tâche ciblée et revalidation de sa session, de son appareil et de sa génération. La réponse GPS et la réconciliation des sessions utilisent le même chemin dédupliqué, y compris si la réponse GPS est perdue. Une réponse ancienne ne notifie pas à la place du nouveau live. Le clic sur la notification revient à l’espace référent. Il n’y a aucun broadcast de jetons push ni dépendance à une notification push pour appliquer la règle.

L’échéance maximale est vérifiée dans chaque callback GPS et par un contrôle local quand JavaScript est actif. Un système qui suspend l’app ne garantit pas l’exécution ponctuelle d’un timer JavaScript : la coupure du capteur exactement à l’échéance hors réseau reste à vérifier sur appareils. Les nouveaux envois après expiration sont refusés même si l’OS reprend plus tard.

La cadence technique initiale (15 secondes / 10 mètres, haute précision) est provisoire. Elle ne remplace pas les seuils métier, configurés côté serveur, ni une mesure terrain de batterie et précision.

## Configuration et validation à finir

- `EXPO_PUBLIC_CONVEX_URL` : déploiement Convex exact visé. URL locale 3210 seulement pour le banc local isolé.
- `EXPO_PUBLIC_API_URL` : origine HTTPS des comptes ; HTTP accepté uniquement en développement explicite. Aucun `localhost` implicite sur un téléphone.
- Aucun jeton fournisseur n’est requis pour le fond IGN du composant MapLibre actuel. Respecter les attributions et les conditions du service IGN ; le téléchargement de zones hors ligne n’est pas implémenté.
- `GOOGLE_SERVICES_JSON` reste facultatif et n’est pas une preuve d’accès à Firebase ou aux stores.
- Les identifiants de bundle existants et le projet EAS existant sont conservés. `eas whoami` a répondu « Not logged in » le 13 octobre : propriété, accès, signatures, fiches et état des stores non vérifiés.

Contrôles automatisés utiles : `pnpm --filter @omasla/expo typecheck`, `lint`, `test`, `expo install --check`, et `expo export --platform all`. L’export génère des bundles JS/Hermes, pas des exécutables natifs signés. Le test cache utilise des fixtures explicitement fictives et couvre les frontières de fraîcheur, la corruption, l’absence de politique, la navigation et les interruptions de sessions. La course d’une réponse GPS tardive, la déduplication des notifications de vitesse et de zone, le refus de permission et la confirmation de fin par réconciliation sont également testés.

Les tests du nouveau parcours de déclaration couvrent la permission au geste et son refus, le GPS ancien/futur, l’expiration de l’acquisition, le vieillissement pendant l’authentification, la perte de réseau, le passage en live et le retour d’une requête précédente. L’APK compilé au commit `fd14356` précède ce changement : il ne valide pas ce formulaire. La permission native, la précision réelle et le retour des réglages de ce nouveau parcours restent à exercer sur iPhone et Android.

Les tickets de builds physiques, permissions iOS, suivi écran verrouillé, retour de connexion, carte Android signée, notifications refusées/accordées, veille/reprise, perte réseau, changement d’appareil et publication restent ouverts tant que ces scénarios n’ont pas été exercés sur de vrais iPhone et Android. Aucun téléversement de binaire ni soumission de store n’est réalisé par ce lot.
