import { Alert, Platform } from "react-native"
import * as Location from "expo-location"

export class TrackingPermissionError extends Error {}

const nativeOnly =
  "La diffusion en arrière-plan est disponible dans l’app iOS ou Android."

function backgroundRequired() {
  return new TrackingPermissionError(
    Platform.OS === "ios"
      ? "Pour diffuser écran verrouillé, choisis « Toujours » dans les réglages de localisation d’Omasla. « Une seule fois » ne suffit pas."
      : "Pour diffuser écran verrouillé, choisis « Toujours autoriser » dans les réglages de localisation d’Omasla.",
  )
}

function foregroundRequired() {
  return new TrackingPermissionError(
    "Autorise la localisation dans les réglages d’Omasla pour diffuser la position du groupe.",
  )
}

function servicesRequired() {
  return new TrackingPermissionError(
    "Active la localisation de ton téléphone dans les réglages.",
  )
}

/** Also used after returning from Settings. Never prompt or start a broadcast here. */
export async function trackingPermissionProblem() {
  if (Platform.OS === "web") return new TrackingPermissionError(nativeOnly)
  if (!(await Location.hasServicesEnabledAsync())) return servicesRequired()
  if (!(await Location.getForegroundPermissionsAsync()).granted)
    return foregroundRequired()
  if (!(await Location.getBackgroundPermissionsAsync()).granted)
    return backgroundRequired()
  return null
}

function confirmBroadcast() {
  return new Promise<boolean>((resolve) => {
    Alert.alert(
      "Partager ta position avec le public ?",
      "Omasla collecte ta localisation et l’envoie à ses serveurs pour afficher la position de ton groupe sur la carte publique, même en arrière-plan, quand tu changes d’app ou verrouilles l’écran. Tu peux arrêter le partage à tout moment dans « Diffusion ».",
      [
        { text: "Annuler", style: "cancel", onPress: () => resolve(false) },
        { text: "J’accepte", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    )
  })
}

/** Only an explicit start, resume or handoff can ask for background access. */
export async function prepareLocationPermissions() {
  if (Platform.OS === "web") throw new TrackingPermissionError(nativeOnly)
  if (!(await confirmBroadcast())) return false
  if (!(await Location.hasServicesEnabledAsync())) throw servicesRequired()
  if (!(await Location.requestForegroundPermissionsAsync()).granted)
    throw foregroundRequired()
  if (!(await Location.requestBackgroundPermissionsAsync()).granted)
    throw backgroundRequired()
  // Android may open Settings, where either permission can change.
  const problem = await trackingPermissionProblem()
  if (problem) throw problem
  return true
}
