"use client"

import { useEffect, useMemo, useState } from "react"
import { useConvexConnectionState, useQuery } from "convex/react"

import { api, nextCatalogTickMs } from "@omasla/convex"

export function usePublicCatalog() {
  const data = useQuery(api.catalog.list, {})
  const connection = useConvexConnectionState()
  const [clock, setClock] = useState(Date.now)
  const [networkAvailable, setNetworkAvailable] = useState(true)
  const received = useMemo(() => ({ data, at: Date.now() }), [data])
  useEffect(() => {
    let timer: number | undefined
    const update = () => {
      window.clearTimeout(timer)
      const localNow = Date.now()
      setClock(localNow)
      setNetworkAvailable(navigator.onLine)
      if (!received.data) return
      const now = received.data.serverNow + Math.max(0, localNow - received.at)
      timer = window.setTimeout(update, nextCatalogTickMs(received.data, now))
    }
    update()
    document.addEventListener("visibilitychange", update)
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", update)
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [received])
  return {
    data,
    now: received.data
      ? received.data.serverNow + Math.max(0, clock - received.at)
      : clock,
    online: networkAvailable && connection.isWebSocketConnected,
    hasConnected: connection.hasEverConnected,
  }
}

export type CatalogState = ReturnType<typeof usePublicCatalog>
