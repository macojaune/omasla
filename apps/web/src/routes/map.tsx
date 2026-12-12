import { createFileRoute } from "@tanstack/react-router"

import MapPage from "~/app/map/page"

export const Route = createFileRoute("/map")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { declaration?: number; groupe?: string } => ({
    ...(search.declaration === 1 || search.declaration === "1"
      ? { declaration: 1 }
      : {}),
    ...(typeof search.groupe === "string" && search.groupe
      ? { groupe: search.groupe }
      : {}),
  }),
  component: MapPage,
})
