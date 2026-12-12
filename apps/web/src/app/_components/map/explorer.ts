import type { PublicCatalog, PublicGroup } from "@omasla/convex"
import { positionClock, positionFreshness } from "@omasla/convex"

export type Filter = "all" | "seen" | "live"

export function normalize(value: string) {
  return value
    .normalize("NFD")
    .toLocaleLowerCase("fr")
    .replace(/[^a-z0-9]/g, "")
}

// A map pin, its directory entry and its walking directions must expire together.
function describe(group: PublicGroup, catalog: PublicCatalog, now: number) {
  const { position } = group
  const freshness = positionFreshness(position, catalog.policy, now)
  const point =
    position &&
    (freshness === "recent" || freshness === "aging") &&
    Number.isFinite(position.latitude) &&
    Math.abs(position.latitude) <= 90 &&
    Number.isFinite(position.longitude) &&
    Math.abs(position.longitude) <= 180
      ? position
      : null
  const broadcast = group.live && point?.source === "referent"
  // A stationary live group may not transmit another point during a break.
  const halt = broadcast ? group.halt : null
  const live = broadcast && (freshness === "recent" || !!halt)
  const status =
    halt?.kind === "break"
      ? "Joue sur place"
      : halt?.kind === "pause"
        ? "En pause"
        : live
          ? "En direct"
          : freshness === "aging" && point
            ? "Position ancienne"
            : point
              ? "Repéré"
              : freshness === "hidden"
                ? "Position trop ancienne"
                : group.live
                  ? "En attente d’un point"
                  : position
                    ? "Position indisponible"
                    : "Pas encore repéré"
  const source =
    position?.source === "referent"
      ? "Membre du groupe"
      : position?.source === "community"
        ? "Public"
        : "Historique"
  const time = position
    ? (position.timestampBasis === "received" ? "Reçue à " : "Observée à ") +
      positionClock(position)
    : ""
  const initials = group.title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase("fr")
  // Keep the same stable index as the native app, without claiming an official badge.
  let hash = 0
  for (const char of group.id)
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return {
    group,
    point,
    live,
    status,
    source,
    time,
    freshness,
    initials,
    color: hash % 6,
  }
}

export type Entry = ReturnType<typeof describe>

export function explore(
  catalog: PublicCatalog | undefined,
  now: number,
  query: string,
  filter: Filter,
  id?: string,
) {
  const key = normalize(query)
  const entries =
    catalog?.groups.map((group) => describe(group, catalog, now)) ?? []
  const matches = entries.filter(({ group }) =>
    normalize(group.title).includes(key),
  )
  const counts = {
    all: matches.length,
    live: matches.filter((item) => item.live).length,
    seen: matches.filter((item) => item.point).length,
  }
  const visible = matches
    .filter((item) =>
      filter === "live" ? item.live : filter === "seen" ? item.point : true,
    )
    .sort(
      (a, b) =>
        Number(b.live) - Number(a.live) ||
        Number(!!b.point) - Number(!!a.point),
    )
  const selected = entries.find(({ group }) => group.id === id)
  const markers = visible.filter((item) => item.point)
  // Browser history or a direct link takes precedence over an old filter.
  if (selected?.point && !markers.includes(selected)) markers.push(selected)
  return { counts, visible, selected, markers }
}

export type Results = ReturnType<typeof explore>
