import { useEffect } from "react"
import { useQuery } from "convex/react"

import { api } from "@omasla/convex"

import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { Newsletter } from "./_components/newsletter"
import { Parade } from "./_components/parade"

export default function HomePage() {
  const { data, now } = usePublicCatalog()
  const enabled = useQuery(api.newsletter.enabled)
  const ready = data !== undefined && enabled !== undefined

  // The directory and signup form load after the browser follows a direct link.
  useEffect(() => {
    if (!ready) return
    const { hash } = window.location
    if (hash !== "#newsletter" && hash !== "#newsletter-confirmee") return
    document
      .getElementById(hash.slice(1))
      ?.scrollIntoView({ behavior: "instant" })
  }, [ready])

  return (
    <Parade
      catalog={data}
      now={now}
      newsletter={enabled ? <Newsletter /> : null}
    />
  )
}
