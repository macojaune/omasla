"use client"

import { lazy, Suspense, useEffect, useState } from "react"
import { ClientOnly, getRouteApi } from "@tanstack/react-router"

import type { Id } from "@omasla/convex"

import type { Filter } from "../_components/map/explorer"
import type { Panel } from "../_components/map/sidebar"
import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { AddPositionDialog } from "../_components/map/add-position-dialog"
import { explore } from "../_components/map/explorer"
import { NavigationBar } from "../_components/map/navigation-bar"
import { Sidebar } from "../_components/map/sidebar"

import "./explorer.css"

const mapRoute = getRouteApi("/map")
const MapComponent = lazy(() => import("../_components/map/map-component"))

function MapLoading() {
  return (
    <div role="status" className="om-viewport">
      Chargement de la carte…
    </div>
  )
}

export default function MapPage() {
  const { groupe } = mapRoute.useSearch()
  const navigate = mapRoute.useNavigate()
  const [panel, setPanel] = useState<Panel>("open")
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [observe, setObserve] = useState(false)
  const [prefill, setPrefill] = useState("")
  const catalog = usePublicCatalog()
  const results = explore(catalog.data, catalog.now, query, filter, groupe)

  useEffect(() => {
    if (groupe) setPanel("open")
  }, [groupe])

  function select(id?: Id<"groups">) {
    setPanel("open")
    void navigate({
      search: (previous) => ({
        ...previous,
        groupe: id,
      }),
      resetScroll: false,
    })
  }
  function add(id = "") {
    setPrefill(id)
    setObserve(true)
  }

  return (
    <div className="om-explorer" data-panel={panel}>
      <NavigationBar onAdd={() => add()} />
      <Sidebar
        panel={panel}
        setPanel={setPanel}
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        results={results}
        unknownGroup={Boolean(groupe && catalog.data && !results.selected)}
        onGroupSelect={select}
        onObserve={() => add(results.selected?.group.id)}
        catalog={catalog}
      />
      <main className="om-map" aria-label="Carte des groupes">
        <ClientOnly fallback={<MapLoading />}>
          <Suspense fallback={<MapLoading />}>
            <MapComponent results={results} onGroupSelect={select} />
          </Suspense>
        </ClientOnly>
      </main>
      <AddPositionDialog
        isOpen={observe}
        onOpenChange={setObserve}
        initialGroup={prefill}
        catalog={catalog}
      />
    </div>
  )
}
