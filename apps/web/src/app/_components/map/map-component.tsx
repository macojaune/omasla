"use client"

import { useEffect, useRef, useState } from "react"
import mapboxgl from "mapbox-gl"

import "mapbox-gl/dist/mapbox-gl.css"

import { useTheme } from "next-themes"

import type { Id } from "@omasla/convex"
import { positionClock, positionFreshness } from "@omasla/convex"

import type { CatalogState } from "~/hooks/usePublicCatalog"
import { env } from "~/env"

interface MapComponentProps {
  selectedGroup: Id<"groups"> | null
  onGroupSelect: (groupId: Id<"groups">) => void
  catalog: CatalogState
}

export default function MapComponent({
  selectedGroup,
  onGroupSelect,
  catalog,
}: MapComponentProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const markers = useRef(new Map<Id<"groups">, mapboxgl.Marker>())
  const { resolvedTheme } = useTheme()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!mapContainer.current || !env.NEXT_PUBLIC_MAPBOX_TOKEN) return
    mapboxgl.accessToken = env.NEXT_PUBLIC_MAPBOX_TOKEN
    const instance = new mapboxgl.Map({
      container: mapContainer.current,
      style:
        resolvedTheme === "dark"
          ? "mapbox://styles/mapbox/dark-v11"
          : "mapbox://styles/mapbox/light-v11",
      center: [-61.533329, 16.241935],
      zoom: 14,
    })
    map.current = instance
    const mountedMarkers = markers.current
    const resize = new ResizeObserver(() => instance.resize())
    resize.observe(mapContainer.current)
    instance.addControl(new mapboxgl.NavigationControl())
    // Geolocation is requested only if the visitor presses this control.
    instance.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: false,
      }),
    )
    instance.on("error", () =>
      setError(
        "La carte est indisponible. Les dernières informations restent consultables dans la liste.",
      ),
    )
    instance.on("load", () => setError(null))
    return () => {
      resize.disconnect()
      mountedMarkers.forEach((marker) => marker.remove())
      mountedMarkers.clear()
      instance.remove()
      map.current = null
    }
  }, [resolvedTheme])

  useEffect(() => {
    const instance = map.current
    if (!instance) return
    // Keep the marker buttons mounted across clock ticks and selection changes
    // so keyboard users retain focus while the position is still visible.
    const obsolete = new Set(markers.current.keys())
    for (const group of catalog.data?.groups ?? []) {
      const freshness = positionFreshness(
        group.position,
        catalog.data?.policy ?? null,
        catalog.now,
      )
      const position = group.position
      if (!position || (freshness !== "recent" && freshness !== "aging"))
        continue
      if (
        !Number.isFinite(position.longitude) ||
        !Number.isFinite(position.latitude)
      )
        continue
      obsolete.delete(group.id)
      let marker = markers.current.get(group.id)
      if (!marker) {
        const button = document.createElement("button")
        button.type = "button"
        button.className =
          "rounded-lg border border-[#faf6ea] bg-[#161318] px-3 py-2 text-sm font-bold text-[#faf6ea] shadow-md focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#5120b1] aria-pressed:z-[1] aria-pressed:border-[#161318] aria-pressed:bg-[#c6b4ff] aria-pressed:text-[#161318] aria-pressed:ring-2 aria-pressed:ring-[#161318] data-[aging=true]:border-amber-800 data-[aging=true]:bg-amber-100 data-[aging=true]:text-amber-950 data-[aging=true]:opacity-75"
        marker = new mapboxgl.Marker({ element: button })
          .setLngLat([position.longitude, position.latitude])
          .addTo(instance)
        markers.current.set(group.id, marker)
      } else {
        marker.setLngLat([position.longitude, position.latitude])
      }
      const element = marker.getElement()
      element.setAttribute("aria-pressed", String(group.id === selectedGroup))
      element.dataset.aging = String(freshness === "aging")
      element.textContent = group.title
      const source =
        position.source === "community"
          ? "Public"
          : position.source === "referent"
            ? group.live && freshness === "recent"
              ? "En direct"
              : "Référent"
            : "Historique"
      const detail = document.createElement("span")
      detail.className = "block text-xs font-normal"
      detail.textContent = `${source} · ${position.timestampBasis === "received" ? "reçu à " : ""}${positionClock(position)}`
      element.append(detail)
      element.setAttribute(
        "aria-label",
        `${group.title} — ${detail.textContent}, ${freshness === "aging" ? "position ancienne" : "position récente"}`,
      )
      element.onclick = () => onGroupSelect(group.id)
    }
    for (const id of obsolete) {
      markers.current.get(id)?.remove()
      markers.current.delete(id)
    }
  }, [catalog.data, catalog.now, onGroupSelect, resolvedTheme, selectedGroup])

  const selected = catalog.data?.groups.find(
    (item) => item.id === selectedGroup,
  )
  const selectedFreshness = positionFreshness(
    selected?.position ?? null,
    catalog.data?.policy ?? null,
    catalog.now,
  )
  const selectedVisible =
    selectedFreshness === "recent" || selectedFreshness === "aging"
  const latitude = selectedVisible ? selected?.position?.latitude : undefined
  const longitude = selectedVisible ? selected?.position?.longitude : undefined
  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return
    map.current?.flyTo({
      center: [longitude, latitude],
      zoom: 15,
      essential: false,
    })
  }, [selectedGroup, latitude, longitude, resolvedTheme])

  if (!env.NEXT_PUBLIC_MAPBOX_TOKEN)
    return (
      <div className="flex h-full items-center justify-center bg-[#161318]/5 p-4 text-center text-sm dark:bg-white/5">
        La carte est indisponible. Consulte les groupes et leurs dernières
        positions dans la liste.
      </div>
    )
  return (
    <>
      <div ref={mapContainer} className="h-full w-full" />
      {error && (
        <p
          role="status"
          className="absolute top-4 right-14 left-4 rounded-md bg-[#faf6ea] p-3 text-sm shadow dark:bg-[#1e1b21]"
        >
          {error}
        </p>
      )}
    </>
  )
}
