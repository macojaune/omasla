"use client"

import { lazy, Suspense, useEffect, useState } from "react"
import { ClientOnly, getRouteApi } from "@tanstack/react-router"

import type { Id } from "@omasla/convex"

import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { NavigationBar } from "../_components/map/navigation-bar"
import { Sidebar } from "../_components/map/sidebar"

const mapRoute = getRouteApi("/map")
const MapComponent = lazy(() => import("../_components/map/map-component"))

function MapLoading() {
  return (
    <div role="status" className="flex h-full items-center justify-center">
      Chargement de la carte…
    </div>
  )
}

export default function MapPage() {
  const { groupe } = mapRoute.useSearch()
  const navigate = mapRoute.useNavigate()
  const [isSidebarOpen, setSidebarOpen] = useState(true)
  const catalog = usePublicCatalog()
  const selectedGroup =
    catalog.data?.groups.find((group) => group.id === groupe)?.id ?? null

  // A history navigation can select a group while the directory is collapsed.
  useEffect(() => {
    if (groupe) setSidebarOpen(true)
  }, [groupe])

  const toggleSelectedGroup = (id: Id<"groups">) => {
    setSidebarOpen(true)
    void navigate({
      search: (previous) => ({
        ...previous,
        groupe: isSidebarOpen && selectedGroup === id ? undefined : id,
      }),
      resetScroll: false,
    })
  }

  return (
    <div className="flex h-dvh flex-col bg-[#faf6ea] text-[#161318] dark:bg-[#1e1b21] dark:text-[#faf6ea]">
      <NavigationBar
        isOpen={isSidebarOpen}
        toggleSidebar={() => setSidebarOpen(!isSidebarOpen)}
      />
      <div className="flex min-h-0 flex-1 flex-col-reverse min-[34rem]:flex-row">
        <Sidebar
          isOpen={isSidebarOpen}
          selectedGroup={selectedGroup}
          unknownGroup={Boolean(groupe && catalog.data && !selectedGroup)}
          onGroupSelect={toggleSelectedGroup}
          catalog={catalog}
        />
        <main
          className="relative min-h-0 min-w-0 flex-1 overflow-hidden"
          aria-label="Carte des groupes"
        >
          <ClientOnly fallback={<MapLoading />}>
            <Suspense fallback={<MapLoading />}>
              <MapComponent
                selectedGroup={selectedGroup}
                onGroupSelect={toggleSelectedGroup}
                catalog={catalog}
              />
            </Suspense>
          </ClientOnly>
        </main>
      </div>
    </div>
  )
}
