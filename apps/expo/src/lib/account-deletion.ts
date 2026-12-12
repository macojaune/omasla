import { Alert, Platform } from "react-native"

import { api } from "@omasla/convex"

import { authenticatedClient } from "./write-api"

const title = "Demander la suppression de ton compte ?"
const explanation =
  "MarvinL.com supprimera ton compte manuellement et te le confirmera sous 7 jours. Ton compte reste actif jusque-là. La suppression est définitive. L’historique conservera le groupe, l’heure et la position sans lien avec ton compte."

function confirmDeletion() {
  if (Platform.OS === "web")
    return Promise.resolve(window.confirm(`${title}\n\n${explanation}`))
  return new Promise<boolean>((resolve) => {
    Alert.alert(
      title,
      explanation,
      [
        { text: "Annuler", style: "cancel", onPress: () => resolve(false) },
        {
          text: "Confirmer la demande",
          style: "destructive",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    )
  })
}

/** A dialog can outlive the account that opened it. Never transfer its consent. */
export async function requestAccountDeletion(
  expectedSubject: string,
  isCurrent: () => boolean,
) {
  if (!(await confirmDeletion()) || !isCurrent()) return false
  const client = await authenticatedClient()
  if (!isCurrent()) return false
  const receipt = await client.mutation(api.contact.requestDeletion, {
    confirmed: true,
    expectedSubject,
  })
  if (!receipt.received) throw new Error("Missing deletion request receipt")
  return true
}
