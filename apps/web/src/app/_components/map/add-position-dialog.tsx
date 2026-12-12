"use client"

import { useEffect, useRef, useState } from "react"
import { getRouteApi } from "@tanstack/react-router"
import { ConvexHttpClient } from "convex/browser"
import { ConvexError } from "convex/values"
import { Loader2 } from "lucide-react"

import { getProviders, signIn } from "@omasla/auth/web-client"
import { api } from "@omasla/convex"
import { Button } from "@omasla/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@omasla/ui/dialog"
import { Label } from "@omasla/ui/label"
import { toast } from "@omasla/ui/toast"

import type { CatalogState } from "~/hooks/usePublicCatalog"
import { useBrowserAuth } from "~/auth/browser"
import { env } from "~/env"
import { useGeolocation } from "~/hooks/useGeolocation"

const mapRoute = getRouteApi("/map")
const draftKey = "omasla-observation-draft"
const networkAvailable = () => navigator.onLine
interface Draft {
  groupId: string
}

function readDraft(): Draft | null {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(draftKey) ?? "null",
    )
    if (!value || typeof value !== "object") return null
    const draft = value as Partial<Draft>
    if (typeof draft.groupId !== "string") return null
    return { groupId: draft.groupId }
  } catch {
    return null
  }
}

function observationError(error: unknown) {
  const data: unknown = error instanceof ConvexError ? error.data : null
  const code =
    data &&
    typeof data === "object" &&
    "code" in data &&
    typeof data.code === "string"
      ? data.code
      : ""
  if (code.includes("GROUP_ALREADY_LIVE"))
    return "Un membre du groupe a lancé le direct. Ta position n’a pas été publiée."
  if (code.includes("INVALID_OBSERVATION_TIME"))
    return "La position est trop ancienne. Actualise-la avant de publier."
  if (code.includes("CONFIGURATION_REQUIRED"))
    return "Les déclarations ne sont pas encore ouvertes."
  if (
    code === "AUTH_REQUIRED" ||
    code === "AUTH_REVOKED" ||
    code === "AUTH_EXPIRED"
  )
    return "Ta session a expiré. Reconnecte-toi avant de publier."
  return "Envoi non confirmé. Vérifie la connexion avant de réessayer. Le partage ne reprendra pas tout seul."
}

export function AddPositionDialog({
  isOpen,
  onOpenChange,
  catalog,
  initialGroup,
}: {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  catalog: CatalogState
  initialGroup: string
}) {
  const { declaration } = mapRoute.useSearch()
  const { status, accessToken } = useBrowserAuth()
  const {
    error: locationError,
    permissionHint,
    isLocating,
    requestPosition,
    reset,
  } = useGeolocation(isOpen)
  const [selectedGroup, setSelectedGroup] = useState("")
  const [isSubmitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef<{ id: string; groupId: string } | null>(null)
  const selected = catalog.data?.groups.find(
    (group) => group.id === selectedGroup,
  )
  const latest = useRef({ selected, status })
  latest.current = { selected, status }

  useEffect(() => {
    if (declaration === 1) onOpenChange(true)
  }, [declaration, onOpenChange])

  useEffect(() => {
    if (!isOpen) return
    const saved = declaration === 1 ? readDraft() : null
    setSelectedGroup(initialGroup || (saved?.groupId ?? ""))
    setError(null)
  }, [isOpen, initialGroup, declaration])

  const attempt = useRef(0)
  useEffect(() => {
    if (!isOpen) {
      attempt.current += 1
      setSubmitting(false)
      reset()
    }
    return () => {
      attempt.current += 1
    }
  }, [isOpen, reset])

  async function connect() {
    setError(null)
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({ groupId: selectedGroup }),
      )
      if (env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        await signIn(undefined, { redirectTo: "/map?declaration=1" })
        return
      }
      const providers = await getProviders()
      if (Object.keys(providers).length === 0) {
        setError(
          "La connexion n'est pas encore disponible. Tu peux continuer à consulter les groupes.",
        )
        return
      }
      await signIn(undefined, { redirectTo: "/map?declaration=1" })
    } catch {
      setError("La connexion est indisponible. Réessaie dans un instant.")
    }
  }

  async function submit() {
    setError(null)
    if (!catalog.online || !networkAvailable()) {
      setError("Les déclarations sont bloquées hors ligne.")
      return
    }
    if (
      status !== "authenticated" ||
      !selected ||
      (!selected.canObserve && request.current?.groupId !== selected.id) ||
      isSubmitting
    )
      return
    const currentAttempt = ++attempt.current
    setSubmitting(true)
    try {
      const token = await accessToken()
      if (!token) throw new Error("Session invalid")
      if (!networkAvailable() || currentAttempt !== attempt.current) return
      const client = new ConvexHttpClient(env.NEXT_PUBLIC_CONVEX_URL)
      client.setAuth(token)
      if (request.current?.groupId !== selected.id)
        request.current = { groupId: selected.id, id: crypto.randomUUID() }
      const requestId = request.current.id
      const acknowledge = () => {
        sessionStorage.removeItem(draftKey)
        request.current = null
        toast.success("Ton observation a été enregistrée avec son heure.")
        onOpenChange(false)
      }
      // A lost response is confirmed first; a retry never republishes an old GPS fix.
      const published = await client.query(api.observations.byRequest, {
        requestId,
      })
      if (currentAttempt !== attempt.current) return
      if (published?.groupId === selected.id) {
        acknowledge()
        return
      }
      if (!latest.current.selected?.canObserve) {
        setError(
          "Un membre vient de lancer le direct pour ce groupe. Ton point n’a pas été envoyé.",
        )
        return
      }
      const position = await requestPosition()
      if (
        !position ||
        currentAttempt !== attempt.current ||
        latest.current.status !== "authenticated"
      )
        return
      if (!networkAvailable()) throw new Error("Network unavailable")
      const point = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        observedAt: position.timestamp,
      }
      try {
        // Direct HTTP has no durable/offline mutation queue.
        await client.mutation(api.observations.create, {
          groupId: selected.id,
          ...point,
          requestId,
        })
      } catch (failure) {
        const confirmed = networkAvailable()
          ? await client
              .query(api.observations.byRequest, { requestId })
              .catch(() => null)
          : null
        if (confirmed?.groupId !== selected.id) throw failure
      }
      if (currentAttempt !== attempt.current) return
      acknowledge()
    } catch (failure) {
      if (currentAttempt === attempt.current)
        setError(observationError(failure))
    } finally {
      if (currentAttempt === attempt.current) setSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="om-dialog max-h-[92dvh] max-w-[94dvw] overflow-y-auto sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Quel groupe vois-tu ?</DialogTitle>
          <DialogDescription>
            Partage uniquement si le groupe passe devant toi. Ta position
            actuelle et l’heure du relevé seront visibles sur la carte.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label htmlFor="observation-group">Groupe</Label>
          <select
            id="observation-group"
            value={selectedGroup}
            disabled={isSubmitting}
            onChange={(event) => {
              setSelectedGroup(event.target.value)
              setError(null)
            }}
            className="bg-background h-11 w-full rounded-md border px-3"
          >
            <option value="">Sélectionner un groupe</option>
            {catalog.data?.groups.map((group) => (
              <option
                key={group.id}
                value={group.id}
                disabled={!group.canObserve}
              >
                {group.title}
                {group.live ? " — en direct" : ""}
              </option>
            ))}
          </select>
          {selected && !selected.canObserve && (
            <p
              role="status"
              className="text-sm text-amber-700 dark:text-amber-400"
            >
              Le partage est réservé au membre du groupe qui assure le direct.
            </p>
          )}
          {permissionHint && permissionHint !== locationError && (
            <p
              role="status"
              className="text-sm text-amber-700 dark:text-amber-400"
            >
              {permissionHint}
            </p>
          )}
          {status !== "authenticated" ? (
            <>
              <p className="text-muted-foreground text-sm">
                Un compte est nécessaire pour publier. Ton groupe sélectionné
                sera conservé pendant la connexion.
              </p>
              <Button
                onClick={() => void connect()}
                disabled={status === "loading"}
              >
                Se connecter
              </Button>
            </>
          ) : (
            !permissionHint && (
              <p className="text-muted-foreground text-sm">
                La localisation sera demandée à l’envoi. Aucun ancien relevé ne
                sera publié et l’heure ne peut pas être modifiée.
              </p>
            )
          )}
          {!catalog.online && (
            <p
              role="status"
              className="text-sm text-amber-700 dark:text-amber-400"
            >
              Connexion nécessaire pour déclarer une position.
            </p>
          )}
          {(error ?? locationError) && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {error ?? locationError}
            </p>
          )}
        </div>
        <DialogFooter className="mt-4 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={() => void submit()}
            disabled={
              status !== "authenticated" ||
              !catalog.online ||
              !selected ||
              (!selected.canObserve &&
                request.current?.groupId !== selected.id) ||
              isSubmitting
            }
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{" "}
            {isLocating
              ? "Recherche de position…"
              : "Publier ma position actuelle"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
