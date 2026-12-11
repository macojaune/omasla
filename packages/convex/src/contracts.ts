import type { Id } from "../convex/_generated/dataModel"

export type AccountRole = "spectator" | "moderator" | "admin"
export interface FreshnessPolicy {
  freshForMs: number
  hideAfterMs: number
}
/** Initial values for seeded environments. Clients always use the current server policy. */
export const initialFreshnessPolicy: FreshnessPolicy = {
  freshForMs: 5 * 60_000,
  hideAfterMs: 20 * 60_000,
}
export type PositionFreshness =
  | "absent"
  | "unconfigured"
  | "recent"
  | "aging"
  | "hidden"
export interface PublicPosition {
  id: Id<"positions">
  latitude: number
  longitude: number
  source: "referent" | "community" | "legacy"
  observedAt: number | null
  receivedAt: number
  timestampBasis: "observed" | "received"
}
/** Break: the group plays in place for the public. Pause: a long stop, the group no longer plays. */
export type HaltKind = "break" | "pause"
export interface HaltView {
  kind: HaltKind
  /** Server time at which the emitter declared this state. */
  since: number
}
export interface PublicGroup {
  id: Id<"groups">
  title: string
  live: boolean
  canObserve: boolean
  position: PublicPosition | null
  /** Only while the group is live; `null` means it is moving (or not live). */
  halt: HaltView | null
}
export interface PublicCatalog {
  serverNow: number
  policy: FreshnessPolicy | null
  groups: PublicGroup[]
}
export type EndReason =
  | "manual"
  | "moderation"
  | "gps_failed"
  | "logout"
  | "duration"
  | "zone"
  | "speed"
  | "revoked"
export interface SessionView {
  id: Id<"liveSessions">
  groupId: Id<"groups">
  status: "active" | "ended"
  deviceId: string
  generation: number
  startedAt: number
  expiresAt: number
  endedAt?: number
  endReason?: EndReason
  emitterAccountId: Id<"accounts">
  isEmitter: boolean
  handoffToAccountId?: Id<"accounts">
  speedWarningAt?: number
  halt?: HaltView
}
export interface TrackingPolicy extends FreshnessPolicy {
  maxDurationMs: number
  maxFutureSkewMs: number
  maxSampleAgeMs: number
  maxAccuracyMeters: number
  zone: {
    latitude: number
    longitude: number
    radiusMeters: number
    confirmationMs: number
  }
  speed: {
    thresholdMps: number
    persistenceMs: number
    warningMs: number
    maxGapMs: number
  }
}

/** `now` must advance even while offline; timestamps are never refreshed by receipt of a cached snapshot. */
export function positionFreshness(
  position: PublicPosition | null,
  policy: FreshnessPolicy | null,
  now: number,
): PositionFreshness {
  if (!position) return "absent"
  if (!policy) return "unconfigured"
  const age = Math.max(0, now - (position.observedAt ?? position.receivedAt))
  if (age >= policy.hideAfterMs) return "hidden"
  return age >= policy.freshForMs ? "aging" : "recent"
}

/** Refresh relative labels at least every 15 s, and markers at each policy boundary. */
export function nextCatalogTickMs(catalog: PublicCatalog, now: number) {
  let delay = 15_000
  const { policy } = catalog
  if (!policy) return delay
  for (const { position } of catalog.groups) {
    if (!position) continue
    const age = now - (position.observedAt ?? position.receivedAt)
    if (age < policy.freshForMs)
      delay = Math.min(delay, policy.freshForMs - age)
    else if (age < policy.hideAfterMs)
      delay = Math.min(delay, policy.hideAfterMs - age)
  }
  return Math.ceil(delay)
}

/** The time on a group sheet is local to the outing, even for viewers abroad. */
export function positionClock(position: PublicPosition) {
  return new Date(
    position.observedAt ?? position.receivedAt,
  ).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Guadeloupe",
  })
}
