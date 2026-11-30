import { useEffect, useRef, useState } from "react"
import { Linking, Platform, ScrollView, StyleSheet, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import * as Crypto from "expo-crypto"
import * as Location from "expo-location"
import { useLocalSearchParams, useRouter } from "expo-router"

import { api } from "@omasla/convex"

import ScreenHeader from "~/components/screen-header"
import SignInPanel from "~/components/sign-in-panel"
import { useCatalog } from "~/lib/catalog"
import {
  ObservationError,
  observationErrorMessage,
  publishCurrentObservation,
} from "~/lib/current-observation"
import { authenticatedClient, friendlyError } from "~/lib/write-api"
import {
  Button,
  Icon,
  Label,
  LoadingIndicator,
  Notice,
  styles,
  usePalette,
} from "~/theme/ui"
import { useNativeAuth } from "~/utils/auth"

const phaseLabels = {
  checking: "Vérification de la connexion…",
  permission: "Autorisation de localisation…",
  locating: "Recherche de ta position actuelle…",
  publishing: "Publication en cours…",
}

export default function Observe() {
  const c = usePalette()
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const router = useRouter()
  const auth = useNativeAuth()
  const catalog = useCatalog()
  const group = catalog.data?.groups.find((item) => item.id === groupId)
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<keyof typeof phaseLabels>("checking")
  const [error, setError] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [success, setSuccess] = useState(false)
  const request = useRef<{ groupId: string; id: string } | null>(null)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  const latest = useRef({ auth, catalog, groupId, group })
  latest.current = { auth, catalog, groupId, group }
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit() {
    if (!group || !catalog.canWrite || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError(null)
    setShowSettings(false)
    setAttempted(true)
    const userId = auth.user?.id
    if (request.current?.groupId !== group.id)
      request.current = { groupId: group.id, id: Crypto.randomUUID() }
    const requestId = request.current.id
    let client: Awaited<ReturnType<typeof authenticatedClient>> | null = null
    const isActive = () =>
      mounted.current &&
      latest.current.groupId === group.id &&
      latest.current.auth.isAuthenticated &&
      latest.current.auth.user?.id === userId
    try {
      await publishCurrentObservation({
        groupId: group.id,
        now: Date.now,
        isActive,
        canObserve: () => latest.current.group?.canObserve === true,
        ensureConnection: async () => {
          if (!latest.current.catalog.canWrite)
            throw new Error("Tu es hors ligne.")
          client = await authenticatedClient()
        },
        findReceipt: () => {
          if (!client) throw new Error("Connecte-toi pour continuer.")
          return client.query(api.observations.byRequest, { requestId })
        },
        requestPermission: Location.requestForegroundPermissionsAsync,
        locate: () =>
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          }),
        publish: async (observation) => {
          if (!client) throw new Error("Connecte-toi pour continuer.")
          await client.mutation(api.observations.create, {
            groupId: group.id,
            requestId,
            ...observation,
          })
        },
        onPhase: setPhase,
      })
      if (isActive()) setSuccess(true)
    } catch (failure) {
      if (isActive()) {
        setError(
          failure instanceof ObservationError
            ? observationErrorMessage(failure)
            : friendlyError(failure),
        )
        setShowSettings(
          failure instanceof ObservationError && failure.code === "settings",
        )
      }
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }
  const confirming = !success && auth.isAuthenticated && !!group
  return (
    <SafeAreaView
      edges={
        Platform.OS === "ios"
          ? ["left", "right", "bottom"]
          : ["top", "left", "right", "bottom"]
      }
      style={[styles.page, { backgroundColor: c.surface }]}
    >
      <ScreenHeader title="Ajouter une position" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          s.content,
          confirming && s.confirmation,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[s.group, { borderBottomColor: c.line }]}>
          <Icon name="pin" color={c.primary} size={26} />
          <View style={{ flex: 1, gap: 3 }}>
            <Label style={s.groupName}>{group?.title ?? "Le groupe"}</Label>
            <Label muted style={s.caption}>
              Observation du public
            </Label>
          </View>
        </View>
        {success ? (
          <>
            <View style={s.intro}>
              <Icon name="check" color={c.success} size={40} />
              <Label accessibilityRole="header" style={s.title}>
                Merci pour le repère.
              </Label>
              <Label muted>
                Ton ajout est publié. Il aide le public à retrouver ce groupe.
              </Label>
            </View>
            <Button
              title="Voir le point sur la carte"
              icon="map"
              onPress={() =>
                // Pops this modal (and a login return, if any) back to the
                // tabs, then the map selects and centres on the group.
                router.dismissTo({
                  pathname: "/",
                  params: { groupId: group?.id ?? groupId },
                })
              }
            />
          </>
        ) : !auth.isAuthenticated ? (
          <SignInPanel
            title="Un compte pour contribuer."
            intro="Connecte-toi pour ajouter la position du groupe près de toi. Tu reviendras ici avant toute publication."
            returnGroupId={groupId}
          />
        ) : !group ? (
          <Notice>Ce groupe n’est pas disponible. Reviens à la liste.</Notice>
        ) : (
          <>
            <Label accessibilityRole="header" style={s.title}>
              Tu le vois ici, maintenant ?
            </Label>
            <View style={s.detailRow}>
              <Icon name="crosshair" color={c.primary} size={23} />
              <Label style={{ flex: 1 }}>
                Ta position et l’heure sont relevées quand tu publies.
              </Label>
            </View>
            <Label muted style={s.caption}>
              Le point et l’heure seront publics. Ton nom reste privé.
            </Label>
            {!group.canObserve && (
              <Notice tone="warning">
                Un membre du groupe le suit en direct. L’ajout de position est
                indisponible pendant ce suivi.
              </Notice>
            )}
            {catalog.offline && (
              <Notice tone="warning">
                Hors ligne. Aucune position ne sera envoyée automatiquement à la
                reconnexion.
              </Notice>
            )}
            {busy && (
              <View style={s.progress} accessibilityLiveRegion="polite">
                <LoadingIndicator />
                <Label muted style={[s.caption, { flex: 1 }]}>
                  {phaseLabels[phase]}
                </Label>
              </View>
            )}
            {error && <Notice tone="error">{error}</Notice>}
            {showSettings && (
              <Button
                title="Ouvrir les réglages"
                variant="secondary"
                onPress={() => {
                  void Linking.openSettings().catch(() =>
                    setError(
                      "Ouvre les réglages du téléphone pour autoriser la localisation de l’app.",
                    ),
                  )
                }}
              />
            )}
            {attempted && error && (
              <Label muted style={s.caption}>
                Réessayer vérifie d’abord si ton ajout a été enregistré. Sinon,
                une nouvelle position sera relevée.
              </Label>
            )}
          </>
        )}
      </ScrollView>
      {confirming && (
        <View style={[styles.content, s.actions, { borderTopColor: c.line }]}>
          <Button
            title={
              attempted && error ? "Réessayer" : "Publier ma position actuelle"
            }
            icon="crosshair"
            busy={busy}
            disabled={!catalog.canWrite || (!group.canObserve && !attempted)}
            onPress={() => void submit()}
          />
        </View>
      )}
    </SafeAreaView>
  )
}
const s = StyleSheet.create({
  content: { maxWidth: 600, paddingTop: 12, paddingBottom: 28, gap: 22 },
  group: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  groupName: { fontSize: 21, lineHeight: 27, fontWeight: "600" },
  intro: { gap: 12, paddingTop: 2 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  caption: { fontSize: 14, lineHeight: 20 },
  confirmation: { gap: 16, paddingBottom: 12 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  actions: {
    maxWidth: 600,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  progress: { flexDirection: "row", alignItems: "center", gap: 12 },
})
