import type {
  HaltKind,
  HaltView,
  PublicCatalog,
  PublicGroup,
} from "@omasla/convex"
import { positionFreshness } from "@omasla/convex"

import { formatDuration, formatElapsed } from "./broadcast-status"

/** What the emitter declares: `null` is « En marche », the default. */
export type HaltChoice = HaltKind | null

export const HALT_CHOICES: readonly {
  kind: HaltChoice
  title: string
  hint: string
}[] = [
  { kind: null, title: "En marche", hint: "Le groupe avance." },
  { kind: "break", title: "Break", hint: "Il joue sur place pour le public." },
  { kind: "pause", title: "Pause", hint: "Arrêt long, il ne joue plus." },
]

/** "12 min", "45 s", "1 h 05": how long the state has lasted. */
export function haltDuration(halt: HaltView, now: number): string {
  return formatDuration(now - halt.since)
}

/** Broadcast card: the state declared by the emitter, with its duration. */
export function broadcastHaltLabel(
  halt: HaltView | null | undefined,
  now: number,
): string {
  if (!halt) return "En marche"
  const since = formatElapsed(now - halt.since)
  return halt.kind === "break"
    ? `Break · joue sur place ${since}`
    : `Pause ${since}`
}

/** Public label, in lists, the map and the group sheet. */
export function publicHaltLabel(halt: HaltView, now: number): string {
  const since = formatElapsed(now - halt.since)
  return halt.kind === "break"
    ? `En break · joue sur place ${since}`
    : `En pause ${since}`
}

export function shortHaltLabel(kind: HaltKind): string {
  return kind === "break" ? "En break" : "En pause"
}

/** Second line of a map card, in place of the point age. */
export function haltSince(halt: HaltView, now: number): string {
  const since = formatElapsed(now - halt.since)
  return halt.kind === "break"
    ? `Joue sur place ${since}`
    : `Ne joue plus ${since}`
}

/** Group sheet: what the state means for a spectator (the duration is in the status chip above). */
export function haltDetail(halt: HaltView): string {
  return halt.kind === "break"
    ? "Le groupe joue sur place : c’est le moment d’y aller."
    : "Le groupe ne joue plus : repos ou repas avant de repartir."
}

/** « Diffusion · AKIYO · Break » in the strip above the tab bar. */
export function broadcastingStrip(
  title: string,
  halt: HaltView | null | undefined,
): string {
  if (!halt) return `Diffusion en cours · ${title}`
  return `Diffusion · ${title} · ${halt.kind === "break" ? "Break" : "Pause"}`
}

/**
 * The state shown to the public: only while the group is live and its point
 * is still on display. A group at a standstill may send few points (the phone
 * only reports movement), so an ageing point keeps the state visible.
 */
export function visibleHalt(
  group: PublicGroup,
  catalog: PublicCatalog,
  now: number,
): HaltView | null {
  if (!group.live || !group.halt || group.position?.source !== "referent")
    return null
  const freshness = positionFreshness(group.position, catalog.policy, now)
  return freshness === "recent" || freshness === "aging" ? group.halt : null
}
