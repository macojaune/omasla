"use client"

import { useCallback, useEffect, useRef, useState } from "react"

const deniedMessage =
  "La localisation est bloquée. Autorise-la dans les réglages de ce site pour pouvoir partager ta position."
const unavailableMessage =
  "La localisation n’est pas disponible dans ce navigateur."

export function useGeolocation(isOpen: boolean) {
  const [permissionHint, setPermissionHint] = useState<string>()
  useEffect(() => {
    setPermissionHint(undefined)
    if (!isOpen) return
    if (!("geolocation" in navigator)) {
      setPermissionHint(unavailableMessage)
      return
    }
    if (!("permissions" in navigator)) return

    let disposed = false
    let permission: PermissionStatus | undefined
    const update = () => {
      setPermissionHint(
        permission?.state === "denied" ? deniedMessage : undefined,
      )
    }
    void navigator.permissions
      .query({ name: "geolocation" })
      .then((result) => {
        if (disposed) return
        permission = result
        update()
        permission.addEventListener("change", update)
      })
      .catch(() => {
        // Some browsers only report permission errors when a position is requested.
      })
    return () => {
      disposed = true
      permission?.removeEventListener("change", update)
    }
  }, [isOpen])

  const [error, setError] = useState<string>()
  const [isLocating, setLocating] = useState(false)
  const generation = useRef(0)
  const reset = useCallback(() => {
    generation.current += 1
    setError(undefined)
    setLocating(false)
  }, [])

  const requestPosition = useCallback(async () => {
    const current = ++generation.current
    setLocating(true)
    setError(undefined)
    try {
      const startedAt = Date.now()
      if (!("geolocation" in navigator)) throw new Error(unavailableMessage)
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(
            resolve,
            (failure) => {
              const message =
                failure.code === 1
                  ? deniedMessage
                  : failure.code === 3
                    ? "Le GPS n’a pas répondu à temps. Réessaie."
                    : "Le GPS ne trouve pas ta position. Vérifie la localisation de ton appareil puis réessaie."
              reject(new Error(message))
            },
            {
              enableHighAccuracy: true,
              timeout: 15_000,
              maximumAge: 0,
            },
          ),
      )
      if (current !== generation.current) return null
      const age = Date.now() - position.timestamp
      if (
        !Number.isFinite(age) ||
        age > 10_000 ||
        age < -5_000 ||
        position.timestamp < startedAt - 1_000
      )
        throw new Error(
          "Le GPS n'a pas fourni une position actuelle. Réessaie.",
        )
      return position
    } catch (failure) {
      if (current !== generation.current) return null
      setError(
        failure instanceof Error
          ? failure.message
          : "Position indisponible. Vérifie l'autorisation de localisation puis réessaie.",
      )
      return null
    } finally {
      if (current === generation.current) setLocating(false)
    }
  }, [])
  return { error, permissionHint, isLocating, requestPosition, reset }
}
