# Installer Omasla DEV sur iPhone et Android

La première bêta vise TestFlight et le test interne Google Play au 31 décembre 2026. [MAR-418](https://linear.app/marvinl/issue/MAR-418) couvre l’installation et la vérification sur téléphones physiques. Les deux plateformes conservent l’identifiant `com.marvinl.omasla` et la version `2.0.0`. Chaque binaire ci-dessous utilise les services DEV. Ne jamais le promouvoir en production.

| Profil EAS | iPhone                                                             | Android                                            | Canaux de mise à jour        |
| ---------- | ------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------- |
| `preview`  | Installation directe, appareil enregistré pour la signature ad hoc | APK à installer directement                        | `terrain`                    |
| `beta`     | IPA de distribution pour TestFlight                                | AAB destiné à la piste de test interne Google Play | `beta-ios` et `beta-android` |

## Vérifier les accès et les cibles

Depuis `apps/expo`, sur un checkout propre du commit de `develop` validé sur simulateur, relever le SHA avec `git rev-parse HEAD`. Vérifier `eas whoami` et `eas project:info`. Le projet attendu est `@marvinldotcom/omasla-app`, identifiant `1674bb77-7b4b-4066-a363-51d3329987c7`.

Le 11 décembre 2026, les derniers builds EAS de chaque plateforme dataient de février 2025, en version `1.1.0`. Les compteurs distants correspondaient aux builds iOS `13` et Android `17`. Ces numéros décrivent l’historique EAS. Vérifier séparément les dernières versions reçues par les stores.

Vérifier les droits sur les deux fiches, la signature de distribution Apple et le certificat de la clé d’import Android. Comparer les compteurs de `eas build:version:get --platform all --profile beta` aux derniers numéros acceptés par les stores. Le profil `beta` incrémente les compteurs distants iOS et Android. En cas d’écart, vérifier l’historique avant de modifier un compteur ou de remplacer une clé.

Les deux profils sélectionnent explicitement [l’environnement EAS](https://docs.expo.dev/eas/environment-variables/usage/) `preview`. Lui fournir les trois variables publiques du projet, en texte clair. Garder les secrets de connexion et les clés de signature hors des variables publiques.

| Variable                            | Valeur attendue                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `EXPO_PUBLIC_API_URL`               | `https://omasla-dev.marvinl.com`                                                                                         |
| `EXPO_PUBLIC_CONVEX_URL`            | `https://lovable-rhinoceros-529.convex.cloud`                                                                            |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Même clé publique que `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` sur le web DEV, instance `living-hare-1417.clerk.accounts.dev` |

Le contrôle suivant évalue la configuration avec les variables EAS, sans lancer de compilation. Partir d’un shell sans variables `EXPO_PUBLIC_*` préchargées. La configuration interrompt également le build distant si une des trois destinations diffère.

```sh
eas env:exec preview 'EXPO_NO_DOTENV=1 EAS_BUILD_PROFILE=beta pnpm exec expo config --type public'
```

## Construire et distribuer

1. Pour tester directement sur les appareils de Marvin, lancer `eas build --profile preview --platform all`. Installer les deux builds et vérifier le lancement à froid sans Metro, le catalogue DEV et la connexion.
2. Pour les stores, lancer `eas build --profile beta --platform all`. Contrôler le SHA, les numéros, les canaux et les artefacts des deux builds terminés. La compilation ne soumet rien aux stores.
3. Après accord pour le dépôt, sélectionner chaque build par son identifiant exact. Vérifier au préalable les groupes TestFlight recevant automatiquement les builds. Renseigner les deux identifiants dans le shell avant les commandes ci-dessous.

```sh
eas submit --profile beta --platform ios --id "${IOS_BUILD_ID:?Identifiant EAS iOS requis}"
eas submit --profile beta --platform android --id "${ANDROID_BUILD_ID:?Identifiant EAS Android requis}"
```

Dans [TestFlight](https://docs.expo.dev/submit/ios/), attendre la fin du traitement et vérifier l’accès du groupe interne. Dans [Google Play](https://docs.expo.dev/submit/android/), le profil crée un brouillon sur la piste `internal`. Contrôler les testeurs et démarrer la diffusion sur cette seule piste dans Play Console. Si la fiche n’a encore reçu aucun AAB et nécessite une intervention manuelle, déposer ce même fichier sur **Test interne**.

## Vérifier sur chaque téléphone

Installer depuis TestFlight et le lien de test Google Play. Pour chaque appareil, consigner le modèle, l’OS, le SHA, l’identifiant EAS, la version et le numéro du build, la source d’installation, le canal, toute mise à jour reçue et les services joints. Vérifier le lancement sans Metro, la lecture de l’annuaire et de la carte sans permission GPS, puis la connexion et la déconnexion. Distinguer ces résultats du [protocole de suivi écran verrouillé](../../../docs/pilote-saison-2027.md).
