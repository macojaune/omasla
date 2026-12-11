import { describe, expect, it } from "vitest"

import type { Id, PublicCatalog, PublicGroup } from "@omasla/convex"

import { isLiveNow, parseCachedCatalog, positionLabel } from "./catalog-model"
import {
  broadcastHaltLabel,
  broadcastingStrip,
  haltDetail,
  visibleHalt,
} from "./halt"
import { bannerState } from "./map-view"

// Fictional group and coordinates, test only.
const now = 1_800_000_000_000
const MINUTE = 60_000
const policy = { freshForMs: 5 * MINUTE, hideAfterMs: 20 * MINUTE }
const group = (
  over: Partial<PublicGroup> & { age?: number } = {},
): PublicGroup => {
  const { age = 0, ...rest } = over
  return {
    id: "fictif" as Id<"groups">,
    title: "Groupe fictif",
    live: true,
    canObserve: false,
    position: {
      id: "p" as Id<"positions">,
      latitude: 16.24,
      longitude: -61.53,
      source: "referent",
      observedAt: now - age,
      receivedAt: now - age,
      timestampBasis: "observed",
    },
    halt: null,
    ...rest,
  }
}
function point(g: PublicGroup) {
  if (!g.position) throw new Error("fixture without position")
  return g.position
}
const catalog = (groups: PublicGroup[]): PublicCatalog => ({
  serverNow: now,
  policy,
  groups,
})

describe("break and pause", () => {
  it("shows a break with its duration, highlighted on the map", () => {
    const g = group({ halt: { kind: "break", since: now - 12 * MINUTE } })
    const c = catalog([g])
    expect(positionLabel(g, c, now)).toBe(
      "En break · joue sur place depuis 12 min",
    )
    expect(bannerState(g, point(g), c, now)).toEqual({
      state: "break",
      faded: false,
    })
    expect(haltDetail({ kind: "break", since: now - 12 * MINUTE })).toMatch(
      /c’est le moment d’y aller/,
    )
  })

  it("keeps a still group live while its point ages", () => {
    const g = group({
      age: 5 * MINUTE,
      halt: { kind: "pause", since: now - 25 * MINUTE },
    })
    const c = catalog([g])
    expect(isLiveNow(g, c, now)).toBe(true)
    expect(positionLabel(g, c, now)).toBe("En pause depuis 25 min")
    expect(bannerState(g, point(g), c, now)).toEqual({
      state: "pause",
      faded: true,
    })
  })

  it("hides the state once the point is hidden or the group is not live", () => {
    const hidden = group({
      age: 20 * MINUTE,
      halt: { kind: "pause", since: now - 55 * MINUTE },
    })
    expect(visibleHalt(hidden, catalog([hidden]), now)).toBeNull()
    const ended = group({
      live: false,
      halt: { kind: "break", since: now - MINUTE },
    })
    expect(visibleHalt(ended, catalog([ended]), now)).toBeNull()
  })

  it("labels the broadcast card and the strip", () => {
    expect(broadcastHaltLabel(null, now)).toBe("En marche")
    expect(
      broadcastHaltLabel({ kind: "break", since: now - 30_000 }, now),
    ).toBe("Break · joue sur place depuis moins d’une minute")
    expect(broadcastingStrip("AKIYO", null)).toBe("Diffusion en cours · AKIYO")
    expect(broadcastingStrip("AKIYO", { kind: "pause", since: now })).toBe(
      "Diffusion · AKIYO · Pause",
    )
  })

  it("reads older cached snapshots without a halt as moving", () => {
    const old = group()
    delete (old as Partial<PublicGroup>).halt
    const parsed = parseCachedCatalog(
      JSON.stringify({ version: 1, savedAt: now, data: catalog([old]) }),
    )
    expect(parsed?.data.groups[0]?.halt).toBeNull()
    expect(
      parseCachedCatalog(
        JSON.stringify({
          version: 1,
          savedAt: now,
          data: catalog([group({ halt: { kind: "nap", since: 1 } as never })]),
        }),
      ),
    ).toBeNull()
  })
})
