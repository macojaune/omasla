"use client"

import { useEffect, useRef, useState } from "react"
import { Focus, MapPin } from "lucide-react"
import mapboxgl from "mapbox-gl"

import "mapbox-gl/dist/mapbox-gl.css"

import { useTheme } from "next-themes"

import type { Id } from "@omasla/convex"

import type { Entry, Results } from "./explorer"
import { env } from "~/env"
import { paintStreets } from "./map-style"

interface MapComponentProps {
  results: Results
  onGroupSelect: (groupId: Id<"groups">) => void
}

const center: [number, number] = [-61.53435, 16.2384]
const unavailable =
  "Carte indisponible. Retrouve les dernières informations dans la liste des groupes."

// setPadding stops an in-flight animation, even if the padding hasn't changed.
// Align first so opening a sheet never interrupts the flight to a selected pin.
function align(instance: mapboxgl.Map, host: HTMLElement, frame: HTMLElement) {
  const left = frame.offsetLeft
  const top = frame.offsetTop
  const right = Math.max(0, host.clientWidth - frame.offsetWidth - left)
  const bottom = Math.max(0, host.clientHeight - frame.offsetHeight - top)
  const prior = instance.getPadding()
  if (
    prior.left !== left ||
    prior.top !== top ||
    prior.right !== right ||
    prior.bottom !== bottom
  )
    instance.setPadding({ top, left, right, bottom })
}

function plaque(entry: Entry) {
  const button = document.createElement("button")
  button.type = "button"
  // Mapbox otherwise overwrites the implicit button role with role="img".
  button.setAttribute("role", "button")
  button.className = "om-pin"
  button.dataset.color = String(entry.color)
  const name = document.createElement("strong")
  const detail = document.createElement("span")
  button.append(name, detail)
  return button
}

export default function MapComponent({
  results,
  onGroupSelect,
}: MapComponentProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const styleReady = useRef(false)
  const markers = useRef(new Map<Id<"groups">, mapboxgl.Marker>())
  const { resolvedTheme } = useTheme()
  const [error, setError] = useState<string | null>(null)
  const night = resolvedTheme === "dark"
  const { markers: points, selected } = results
  const canLoad = !!env.NEXT_PUBLIC_MAPBOX_TOKEN

  useEffect(() => {
    const host = mapContainer.current
    const frame = viewport.current
    if (!host || !frame || !env.NEXT_PUBLIC_MAPBOX_TOKEN) return
    if (!mapboxgl.supported()) {
      setError(unavailable)
      return
    }
    const instance = new mapboxgl.Map({
      container: host,
      accessToken: env.NEXT_PUBLIC_MAPBOX_TOKEN,
      style: "mapbox://styles/mapbox/light-v11",
      center,
      zoom: 14.6,
      language: "fr",
      locale: {
        "AttributionControl.ToggleAttribution": "Crédits de la carte",
        "GeolocateControl.FindMyLocation": "Me localiser",
        "GeolocateControl.LocationNotAvailable": "Localisation indisponible",
        "Map.Title": "Carte du carnaval de Guadeloupe",
        "NavigationControl.ResetBearing": "Orienter au nord",
        "NavigationControl.ZoomIn": "Zoom avant",
        "NavigationControl.ZoomOut": "Zoom arrière",
      },
    })
    map.current = instance
    const mountedMarkers = markers.current
    const arrange = () => {
      instance.resize()
      align(instance, host, frame)
    }
    const resize = new ResizeObserver(arrange)
    resize.observe(frame)
    resize.observe(host)
    arrange()
    instance.addControl(new mapboxgl.NavigationControl())
    // Geolocation is requested only if the visitor presses this control.
    instance.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: false,
      }),
    )
    instance.on("error", () => setError(unavailable))
    instance.on("idle", () => setError(null))
    return () => {
      resize.disconnect()
      mountedMarkers.forEach((marker) => marker.remove())
      mountedMarkers.clear()
      instance.remove()
      map.current = null
      styleReady.current = false
    }
  }, [])

  useEffect(() => {
    const instance = map.current
    if (!instance) return
    const paint = () => {
      styleReady.current = true
      paintStreets(instance, night)
    }
    instance.on("style.load", paint)
    // In Mapbox 3.9 getStyle() throws until style.load.
    if (styleReady.current || instance.isStyleLoaded()) paint()
    return () => {
      instance.off("style.load", paint)
    }
  }, [night])

  useEffect(() => {
    const instance = map.current
    if (!instance) return
    // Reuse focusable controls through each clock tick and GPS update.
    const obsolete = new Set(markers.current.keys())
    for (const entry of points) {
      const { group, point, status, time, source, freshness, live } = entry
      if (!point) continue
      obsolete.delete(group.id)
      let marker = markers.current.get(group.id)
      const lngLat: [number, number] = [point.longitude, point.latitude]
      if (!marker) {
        marker = new mapboxgl.Marker({
          element: plaque(entry),
          anchor: "bottom",
          offset: [0, -14],
        })
          .setLngLat(lngLat)
          .addTo(instance)
        markers.current.set(group.id, marker)
      } else marker.setLngLat(lngLat)
      const element = marker.getElement()
      element.setAttribute(
        "aria-pressed",
        String(group.id === selected?.group.id),
      )
      element.dataset.aging = String(freshness === "aging")
      element.dataset.live = String(live)
      const name = element.querySelector("strong")
      const meta = element.querySelector("span")
      if (name) name.textContent = group.title
      if (meta)
        meta.textContent =
          (live ? status : freshness === "aging" ? "Ancien" : source) +
          " · " +
          time
      element.setAttribute(
        "aria-label",
        group.title + ", " + status + ", " + source + ", " + time,
      )
      element.onclick = () => onGroupSelect(group.id)
    }
    for (const id of obsolete) {
      markers.current.get(id)?.remove()
      markers.current.delete(id)
    }
  }, [points, onGroupSelect, selected])

  const latitude = selected?.point?.latitude
  const longitude = selected?.point?.longitude
  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return
    if (map.current && mapContainer.current && viewport.current)
      align(map.current, mapContainer.current, viewport.current)
    map.current?.flyTo({
      center: [longitude, latitude],
      zoom: 15.8,
      essential: false,
    })
  }, [selected?.group.id, latitude, longitude])

  function fit() {
    const instance = map.current
    if (!instance) return
    if (!points.length) {
      instance.flyTo({ center, zoom: 14.6, bearing: 0, pitch: 0 })
      return
    }
    const bounds = new mapboxgl.LngLatBounds()
    for (const { point } of points)
      if (point) bounds.extend([point.longitude, point.latitude])
    const inset = instance.getPadding()
    instance.fitBounds(bounds, {
      maxZoom: 16,
      padding: {
        top: (inset.top ?? 0) + 80,
        bottom: (inset.bottom ?? 0) + 64,
        left: (inset.left ?? 0) + 60,
        right: (inset.right ?? 0) + 60,
      },
      retainPadding: false,
      duration: 600,
    })
  }

  return (
    <>
      {canLoad && <div ref={mapContainer} className="om-canvas" />}
      <div ref={viewport} className="om-viewport">
        {error || !canLoad ? (
          <p role="status" className="om-warning">
            {unavailable}
          </p>
        ) : (
          <button
            type="button"
            className="om-center"
            onClick={fit}
            aria-label={
              points.length
                ? "Cadrer les groupes repérés"
                : "Recentrer sur Pointe-à-Pitre"
            }
          >
            {points.length ? (
              <Focus aria-hidden="true" size={18} />
            ) : (
              <MapPin aria-hidden="true" size={18} />
            )}
            {points.length ? "Tout cadrer" : "Pointe-à-Pitre"}
          </button>
        )}
      </div>
    </>
  )
}
