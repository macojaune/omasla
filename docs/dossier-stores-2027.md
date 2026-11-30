# Dossier de revue Omasla pour iOS et Android

## Fiche proposée

**Omasla — Retrouve les groupes de carnaval.** Consulte les groupes sur la carte de Pointe-à-Pitre. Leur fiche indique la source et l’âge du dernier point disponible. Avec un compte, tu peux signaler un groupe que tu vois passer. Les membres habilités peuvent diffuser la position de leur groupe pendant sa sortie.

**Justification de la localisation en arrière-plan.** Pendant une sortie, le membre habilité marche avec le groupe et garde souvent son téléphone verrouillé. Après son choix « Démarrer la diffusion », Omasla utilise la position du téléphone même en arrière-plan pour mettre à jour la position publique du groupe. Le membre peut arrêter la diffusion dans l’app. Une personne qui consulte les groupes peut refuser la localisation et continuer à utiliser l’annuaire et les fiches.

## Parcours à fournir à l’équipe de revue

1. Installer la candidate identifiée par plateforme, numéro de build et SHA. Ouvrir la carte, chercher un groupe puis sa fiche, sans utiliser le bouton de localisation. Vérifier qu’un groupe sans point reste consultable.
2. Utiliser le compte de revue et le groupe de test communiqués en privé dans la console du store. Le compte doit être habilité pour ce seul groupe et fonctionner pendant toute la revue. Vérifier avant envoi que le reviewer peut se connecter sans intervention personnelle de l’équipe.
3. Ouvrir **Moi → Diffuser la position de mon groupe → Démarrer la diffusion**. Montrer l’explication dans l’app, puis les demandes système sur chaque OS. Vérifier le cas d’un refus. Une déclaration ponctuelle depuis **Ajouter** utilise la position au premier plan.
4. Avec deux appareils, verrouiller l’émetteur pendant le déplacement et montrer sur l’autre téléphone le groupe et l’heure du nouveau point. Rouvrir l’app, choisir **Arrêter** et vérifier la fin côté spectateur. Le protocole terrain donne les contrôles détaillés. [Sorties pilotes](pilote-saison-2027.md)
5. Préparer des captures de la carte, d’une fiche et de l’écran Diffusion dans la candidate de chaque OS. Pour Google Play, enregistrer sur Android la justification visible avant l’autorisation système, l’activation et l’effet en arrière-plan. Masquer les identifiants de compte et utiliser une sortie de test identifiée.

## Pièces à compléter avant soumission

| Pièce | Vérification attendue |
| --- | --- |
| App Store Connect | Confirmer le compte, le rôle de soumission, l’app et le build. Vérifier les informations de connexion pour la revue et les réponses de confidentialité pour l’app et ses SDK. |
| Play Console | Confirmer le compte, le rôle, la piste et l’AAB. Comparer le manifeste final aux permissions déclarées. Renseigner l’accès de revue, la déclaration de localisation en arrière-plan, la vidéo Android et le formulaire sur la sécurité des données. |
| Données | Distinguer la position de consultation, l’observation ponctuelle et les points de session transmis au backend. Examiner aussi identifiant de compte, habilitation, sessions et événements de modération, ainsi que les données traitées par les fournisseurs réellement activés dans la candidate. Vérifier la durée, la suppression de compte et les coordonnées de contact avec le responsable avant de remplir les formulaires. |
| Politique publique | La page actuelle contient des passages de modèle marchand sur les commandes et la publicité. Faire valider un texte conforme aux traitements effectifs dans MAR-352 et vérifier son URL publique depuis les deux consoles. |
| Preuves | MAR-418 couvre les installations internes. MAR-350 et MAR-361 couvrent la recette et les sorties physiques. Les captures de développement et la recette sur simulateur restent identifiées comme telles. Les captures, la vidéo Android et les numéros des candidates de distribution sont encore à fournir. |

L’identifiant applicatif configuré sur les deux plateformes est `com.marvinl.omasla`. Le projet Expo est `@marvinldotcom/omasla-app`. Les accès App Store Connect et Play Console ainsi que la personne responsable de la soumission doivent être confirmés séparément. Les étapes de publication et d’installation depuis les stores sont suivies dans MAR-420 et MAR-421.

Sources officielles consultées le 29 novembre 2026. [Apple – App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [Apple – App privacy details](https://developer.apple.com/app-store/app-privacy-details/) · [Google Play – Background location](https://support.google.com/googleplay/android-developer/answer/9799150) · [Google Play – Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)
