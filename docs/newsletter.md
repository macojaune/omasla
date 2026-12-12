# Newsletter Omasla

L’inscription se fait depuis la section L’appli ou directement à `/#newsletter`. La case d’accord doit être cochée. La confirmation est gérée par [le double opt-in de Brevo](https://developers.brevo.com/reference/create-doi-contact). Seul le clic dans l’e-mail confirme l’adresse. La page de retour ne modifie aucune inscription.

## Activation par environnement

1. Dans le compte Brevo de MarvinL.com, créer une **liste vide dédiée à cet environnement**, sans automatisation. Conserver des listes séparées pour DEV et PROD.
2. Préparer un modèle transactionnel actif avec un expéditeur vérifié. Le bouton de confirmation doit avoir pour lien `{{ params.DOIurl }}`. Le modèle décrit les annonces de sortie et les nouveautés de l’application. Adapter aussi le lien de confidentialité au domaine concerné.
3. Vérifier la cible Convex et son origine HTTPS `AUTH_ISSUER_URL` sans barre oblique finale. La clé serveur `CONTACT_BREVO_API_KEY` est partagée avec les alertes de contact. Définir `NEWSLETTER_LIST_ID` et `NEWSLETTER_TEMPLATE_ID` dans Convex. L’absence de l’un de ces deux identifiants désactive le formulaire et les nouvelles demandes.
4. Tester avec une adresse autorisée. Contrôler le retour sur `/#newsletter-confirmee` et l’appartenance à la bonne liste après confirmation dans Brevo. Seule la liste de cet environnement fait foi.

Le site ne lance aucune campagne. Les futurs envois doivent cibler la liste confirmée et inclure le lien de désinscription de Brevo. Respecter les désinscriptions et exclusions, y compris si un contact figure dans plusieurs listes.

## Limites d’envoi

Convex ne conserve que des empreintes HMAC temporaires pour les quotas. Une adresse peut faire une demande toutes les dix minutes, avec un plafond global de 60 par heure. Les tentatives qui échouent chez le fournisseur comptent dans ce plafond. Chaque enregistrement est programmé pour suppression après une heure.
