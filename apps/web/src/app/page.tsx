import { useQuery } from "convex/react"

import { api } from "@omasla/convex"

import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { Newsletter } from "./_components/newsletter"
import { Parade } from "./_components/parade"

export default function HomePage() {
  const { data, now } = usePublicCatalog()
  const enabled = useQuery(api.newsletter.enabled)
  return (
    <Parade
      catalog={data}
      now={now}
      newsletter={enabled ? <Newsletter /> : null}
    />
  )
}
