# Dossier de revue Omasla pour iOS et Android

**MarvinL.com** édite Omasla. Marvin décide des dépôts et vérifie les comptes, les rôles et les signatures Apple et Google. Au 11 décembre 2026, ces accès aux stores restent à confirmer pour l’application `com.marvinl.omasla`. Le projet Expo est `@marvinldotcom/omasla-app`.

## Bêta à installer au 31 décembre 2026

Après l’accord de Marvin sur simulateur, vérifier les deux appareils physiques dès le 21 décembre. Suivre le [guide des builds DEV](../apps/expo/docs/beta-stores.md) pour identifier les deux binaires et le [protocole pilote](pilote-saison-2027.md) pour les essais. Les builds `beta` communiquent avec les services DEV. Consigner séparément les étapes sur [MAR-418](https://linear.app/marvinl/issue/MAR-418).

| Piste | À vérifier avant dépôt | Preuve de disponibilité |
| --- | --- | --- |
| [TestFlight interne](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/) | Fiche App Store Connect, équipe Apple, signature de distribution, groupes automatiques et rôle du testeur. | Build traité et accessible au groupe interne. Installation depuis TestFlight sur iPhone, lancement et lecture du catalogue DEV. |
| [Test interne Google Play](https://support.google.com/googleplay/android-developer/answer/9845334?hl=fr) | Fiche Play Console, certificat d’import, AAB signé, liste de testeurs et lien d’inscription. | Diffusion du brouillon sur la piste interne, puis installation depuis Google Play sur Android, lancement et lecture du catalogue DEV. |

Le test interne iOS est réservé aux utilisateurs admissibles d’App Store Connect. Pour les groupes pilotes de janvier, préparer les [tests externes TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/) avant les sorties. Apple examine le premier build destiné aux testeurs externes. Prévoir les coordonnées de revue, le compte d’essai et les consignes ci-dessous.

Sur Google Play, une app distribuée **uniquement** en test interne est dispensée du formulaire [Sécurité des données](https://support.google.com/googleplay/android-developer/answer/10787469?hl=fr). Vérifier les autres pistes actives. Si le compte personnel relève des [exigences de test fermé](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr), prévoir 12 testeurs inscrits sans interruption pendant 14 jours pour demander l’accès à la production. Le test interne de décembre reste indépendant.

## Fiche proposée

**Omasla — Retrouve les groupes de carnaval.** Consulte les groupes sur la carte de Pointe-à-Pitre. Leur fiche indique la source et l’âge du dernier point disponible. Avec un compte, tu peux signaler un groupe que tu vois passer. Les membres habilités peuvent diffuser la position de leur groupe pendant sa sortie.

**Justification de la localisation en arrière-plan.** Pendant une sortie, le membre habilité marche avec le groupe et garde souvent son téléphone verrouillé. Quand il choisit de démarrer la diffusion et donne son accord, Omasla collecte la position du téléphone et l’envoie à ses serveurs, même en arrière-plan, pour mettre à jour la position publique du groupe. Le membre peut arrêter la diffusion dans l’app. Chacun peut consulter la carte et les fiches sans autoriser la localisation.

## Parcours à fournir à l’équipe de revue

1. Installer la candidate identifiée par plateforme, numéro de build et SHA. Ouvrir la carte, chercher un groupe puis sa fiche sans utiliser le bouton de localisation. Vérifier qu’un groupe sans point reste consultable.
2. Utiliser le compte de revue et le groupe d’essai indiqués dans la console privée du store. Marvin doit vérifier avant envoi que le compte est habilité pour ce seul groupe, que la connexion fonctionne sans intervention de l’équipe et que le service restera disponible pendant la revue. Préciser les limites géographiques du suivi et fournir une démonstration depuis la zone couverte.
3. Ouvrir **Moi → Diffuser la position de mon groupe → Démarrer la diffusion**. Montrer l’explication avant les demandes système. Vérifier l’annulation, le refus et le cas « Une seule fois » sur iPhone. Un ajout ponctuel avec le bouton **+** utilise uniquement la position au premier plan.
4. Après consentement, verrouiller l’émetteur pendant le déplacement et montrer sur l’autre téléphone le groupe et l’heure du nouveau point. Rouvrir l’app, choisir **Arrêter → Confirmer l’arrêt** et vérifier la fin du direct côté spectateur.
5. Préparer des captures de la carte, d’une fiche et de l’écran Diffusion sur chaque candidate. Pour la [déclaration de localisation en arrière-plan Google Play](https://support.google.com/googleplay/android-developer/answer/9799150?hl=fr), filmer sur Android physique une seule fonctionnalité en 30 secondes maximum. Montrer le chemin d’activation, l’explication, l’invite système et l’effet écran verrouillé. Masquer les identifiants et vérifier l’accès au lien vidéo.

## Données et demandes de suppression

Les parcours DEV sont en cours de validation dans [MAR-352](https://linear.app/marvinl/issue/MAR-352). Vérifier la [politique de confidentialité](https://omasla-dev.marvinl.com/politique-de-confidentialite), le [formulaire de contact](https://omasla-dev.marvinl.com/contact) et la [demande de suppression](https://omasla-dev.marvinl.com/suppression-de-compte). Tester la demande authentifiée sur le web sans l’app et depuis **Moi → Supprimer mon compte**. Le compte reste actif jusqu’au traitement humain par MarvinL.com.

Pour la [suppression chez Apple](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion), MarvinL.com s’engage à supprimer le compte et à confirmer la fin du traitement sous 7 jours à compter de la demande. Vérifier le délai annoncé dans les deux parcours et la confirmation envoyée par la permanence. Pour [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111?hl=fr), vérifier que le lien web public permet de lancer la demande sans réinstaller l’app.

Contrôler la suppression effective sur un compte d’essai dédié, avec révocation des accès et détachement des positions dès la suppression. Pour les comptes conservés, la règle retenue prévoit de détacher les positions de la saison 2027 après le mercredi des Cendres. Confirmer la date d’exécution et vérifier que seuls les éléments prévus pour l’historique et les statistiques restent associés au relevé, dont le groupe, l’heure et le point. Une demande enregistrée laisse ces opérations à vérifier.

## Avant toute publication publique

Aucune date publique n’est fixée. Marvin vérifie les pièces de [MAR-419](https://linear.app/marvinl/issue/MAR-419) sur de nouvelles candidates reliées aux services de production, après autorisation de cette livraison.

- Comparer les fiches, captures, permissions, justificatifs et accès de revue au comportement réel des versions signées. Vérifier le manifeste Android final et les déclarations de confidentialité des SDK iOS.
- Distinguer la consultation de sa propre position, l’observation publique et les points de diffusion transmis au serveur. Inventorier comptes, habilitations, sessions, événements de modération, demandes et traitements des fournisseurs. Remplir les [déclarations Apple](https://developer.apple.com/app-store/app-privacy-details/) et Google selon les données réellement collectées, leurs usages et leur lien avec le compte.
- Vérifier les URL publiques de confidentialité, de support et de suppression depuis les deux consoles, ainsi que les [consignes de revue Apple](https://developer.apple.com/app-store/review/guidelines/). Contrôler la disponibilité des services pendant la revue.
- Suivre séparément le dépôt, la réponse du store, la diffusion publique et l’installation réelle pour [iOS](https://linear.app/marvinl/issue/MAR-420) et [Android](https://linear.app/marvinl/issue/MAR-421).
