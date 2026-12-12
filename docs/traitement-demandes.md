# Traiter les demandes Omasla

MarvinL.com traite les messages et demandes depuis **Demandes privées** dans la console. L’accès exige le rôle administrateur. Les modérateurs n’ont pas accès aux coordonnées. La liste est paginée, de la plus ancienne demande à la plus récente. Après traitement, la clôture efface le message. Une demande de suppression reste ouverte tant que le compte existe.

La console conserve la demande même si l’alerte par courriel échoue. Pour activer les alertes, configurer dans le déploiement Convex les trois variables serveur `CONTACT_BREVO_API_KEY`, `CONTACT_FROM` et `CONTACT_TO`. Vérifier l’expéditeur chez Brevo et l’URL `AUTH_ISSUER_URL`. Le courriel invite à ouvrir la console sans inclure le message ou les données du demandeur. Vérifier la file régulièrement et contrôler les éventuelles erreurs de l’action interne `contact:notify`.

## Suppression manuelle d’un compte Clerk

MarvinL.com s’engage à supprimer le compte et à en confirmer la suppression au titulaire sous 7 jours à compter de la demande. La permanence vérifie chaque jour la boîte privée, y compris si aucune alerte n’est arrivée. Le courriel de notification destiné à la permanence ne vaut pas confirmation au titulaire.

1. Vérifier l’environnement et la demande confirmée dans la console. Seule la demande authentifiée fournit le compte à traiter. Un texte reçu dans le formulaire public ne suffit jamais à autoriser une suppression. Relever en privé la référence et le sujet Clerk de la demande, puis identifier le moyen de confirmer la fin du traitement au titulaire.
2. Exécuter la mutation interne `erasure:processDeletion` sur ce déploiement avec `requestId`, `expectedSubject` et `dryRun: true`. Vérifier le résultat `ready` et les compteurs. Si un direct est actif, le faire arrêter ou attendre la fin du relais. Conserver un autre administrateur. En cas de refus, résoudre le motif et répéter la simulation avant toute suppression chez Clerk.
3. Vérifier que la demande et le compte visés n’ont pas changé. Utiliser uniquement l’instance Clerk associée à ce déploiement pour supprimer l’identité validée. Confirmer sa disparition et attendre l’expiration de tout jeton Omasla déjà délivré, actuellement valable au plus 60 secondes. Refaire la simulation. Les deux confirmations suivantes attestent ces contrôles humains.
4. Appeler la même mutation avec la même cible, `dryRun: false`, `clerkDeleted: true` et `tokensExpired: true`. Vérifier le résultat `erased`, l’absence d’accès, les relevés dissociés et la disparition de l’identité dans la boîte privée. Les relevés du groupe conservent le lieu et l’heure. Les archives 2025 et 2026 restent intactes.
5. Confirmer la fin du traitement au titulaire par son canal vérifié, puis clôturer la demande et effacer les coordonnées temporaires utilisées pour la réponse.

La mutation est atomique. Elle refuse les identités ambiguës et les volumes dépassant 8 000 positions opérationnelles au total, 750 lignes par autre table contrôlée ou 3 000 références à modifier. Pour les volumes supérieurs, préparer une procédure indexée par lots, la valider à blanc et vérifier la reprise avant toute intervention sur l’identité. Le détachement collectif de fin de saison est distinct de la suppression d’un compte.
