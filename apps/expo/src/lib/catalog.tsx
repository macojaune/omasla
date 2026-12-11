import type { PropsWithChildren } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { AppState } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useNetInfo } from "@react-native-community/netinfo"
import { useConvex } from "convex/react"

import type { PublicCatalog } from "@omasla/convex"
import { api, nextCatalogTickMs } from "@omasla/convex"

import type { CachedCatalog } from "./catalog-model"
import { catalogTime, parseCachedCatalog } from "./catalog-model"

const CACHE_KEY = "omasla.public-catalog.v1"
interface CatalogContextValue {
  data: PublicCatalog | null
  now: number
  /** Device clock at the last tick, to compare with `savedAt`. */
  localNow: number
  savedAt: number | null
  loaded: boolean
  error: string | null
  offline: boolean
  canWrite: boolean
  refreshing: boolean
  refresh: () => void
}
const Context = createContext<CatalogContextValue | null>(null)
export function CatalogProvider({ children }: PropsWithChildren) {
  const convex = useConvex()
  const network = useNetInfo()
  const [snapshot, setSnapshot] = useState<CachedCatalog | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [cacheRead, setCacheRead] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [tick, setTick] = useState(Date.now())
  const receivedFresh = useRef(false)
  const currentSnapshot = useRef<CachedCatalog | null>(null)
  const canWrite =
    network.isConnected === true && network.isInternetReachable !== false
  const offline =
    network.isConnected === false || network.isInternetReachable === false
  const save = useCallback((data: PublicCatalog) => {
    receivedFresh.current = true
    const value: CachedCatalog = {
      version: 1,
      savedAt:
        currentSnapshot.current?.data.serverNow === data.serverNow
          ? currentSnapshot.current.savedAt
          : Date.now(),
      data,
    }
    currentSnapshot.current = value
    setSnapshot(value)
    setLoaded(true)
    setError(null)
    setRefreshing(false)
    void AsyncStorage.setItem(CACHE_KEY, JSON.stringify(value)).catch(() => {
      /* Live data remains usable when storage is unavailable. */
    })
  }, [])
  useEffect(() => {
    let active = true
    void AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (!active || receivedFresh.current) return
        const stored = parseCachedCatalog(raw)
        if (stored) {
          currentSnapshot.current = stored
          setSnapshot(stored)
          setLoaded(true)
        }
      })
      .catch(() => {
        /* A missing cache never blocks the public subscription. */
      })
      .finally(() => {
        if (active) setCacheRead(true)
      })
    const initialTimeout = setTimeout(() => {
      if (!receivedFresh.current) {
        setError("La connexion au suivi est indisponible. Réessaie.")
        setLoaded(true)
      }
    }, 12_000)
    const watch = convex.watchQuery(api.catalog.list, {})
    const update = () => {
      try {
        const result = watch.localQueryResult()
        if (result) save(result)
      } catch {
        setError(
          "Les positions ne se mettent pas à jour. Réessaie dans un instant.",
        )
        setLoaded(true)
        setRefreshing(false)
      }
    }
    const unsubscribe = watch.onUpdate(update)
    update()
    return () => {
      active = false
      unsubscribe()
      clearTimeout(initialTimeout)
    }
  }, [convex, save])
  useEffect(() => {
    if (!snapshot) return
    let timer: ReturnType<typeof setTimeout>
    const update = () => {
      const localNow = Date.now()
      setTick(localNow)
      const now = catalogTime(snapshot, localNow)
      timer = setTimeout(update, nextCatalogTickMs(snapshot.data, now))
    }
    update()
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") return
      clearTimeout(timer)
      update()
    })
    return () => {
      appState.remove()
      clearTimeout(timer)
    }
  }, [snapshot])
  const refresh = useCallback(() => {
    if (offline || refreshing) return
    setRefreshing(true)
    void convex
      .query(api.catalog.list, {})
      .then(save)
      .catch(() => {
        setError("La connexion au suivi est indisponible. Réessaie.")
        setRefreshing(false)
        setLoaded(true)
      })
  }, [convex, offline, refreshing, save])
  const value = useMemo(
    () => ({
      data: snapshot?.data ?? null,
      now: snapshot ? catalogTime(snapshot, tick) : tick,
      localNow: tick,
      savedAt: snapshot?.savedAt ?? null,
      loaded: loaded || (offline && cacheRead),
      error,
      offline,
      canWrite,
      refreshing,
      refresh,
    }),
    [
      snapshot,
      tick,
      loaded,
      cacheRead,
      error,
      offline,
      canWrite,
      refreshing,
      refresh,
    ],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useCatalog() {
  const value = useContext(Context)
  if (!value) throw new Error("CatalogProvider missing")
  return value
}
