import { useEffect, useRef } from "react"
import { formatDistance } from "date-fns"
import { fr } from "date-fns/locale"
import { Check } from "lucide-react"

import type { FreshnessPolicy, PublicGroup } from "@omasla/convex"
import { positionClock, positionFreshness } from "@omasla/convex"

interface GroupCardProps {
  group: PublicGroup
  policy: FreshnessPolicy | null
  now: number
  isSelected: boolean
  onClick: () => void
}

export function GroupCard({
  group,
  policy,
  now,
  isSelected,
  onClick,
}: GroupCardProps) {
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isSelected) return
    const frame = requestAnimationFrame(() =>
      card.current?.scrollIntoView({ block: "nearest" }),
    )
    return () => cancelAnimationFrame(frame)
  }, [isSelected])

  const position = group.position
  const freshness = positionFreshness(position, policy, now)
  const canNavigate =
    position && (freshness === "recent" || freshness === "aging")
  const source =
    position?.source === "community"
      ? "Observation publique"
      : position?.source === "referent"
        ? "Position du référent"
        : "Position historique"
  return (
    <div
      ref={card}
      className={
        isSelected
          ? "bg-[#c6b4ff]/35 shadow-[inset_4px_0_#c6b4ff] dark:bg-[#c6b4ff]/15"
          : "hover:bg-current/5"
      }
    >
      <button
        type="button"
        className="block min-h-12 w-full px-5 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5120b1] dark:focus-visible:outline-[#c6b4ff]"
        onClick={onClick}
        aria-pressed={isSelected}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-bold [overflow-wrap:anywhere]">
            {isSelected && (
              <Check
                aria-hidden="true"
                size={16}
                className="shrink-0 text-[#5120b1] dark:text-[#c6b4ff]"
              />
            )}
            {group.title}
          </span>
          {group.live && (
            <span className="shrink-0 rounded-full bg-[#c6b4ff] px-2 py-0.5 text-xs font-bold text-[#161318]">
              En direct
            </span>
          )}
        </span>
        {position ? (
          <span className="mt-1 block text-xs leading-5 text-current/80">
            {source} ·{" "}
            {position.timestampBasis === "received"
              ? "reçue à "
              : "observée à "}
            <time
              dateTime={new Date(
                position.observedAt ?? position.receivedAt,
              ).toISOString()}
            >
              {positionClock(position)}
            </time>
            {" · "}
            {formatDistance(position.observedAt ?? position.receivedAt, now, {
              addSuffix: true,
              locale: fr,
            })}
            {freshness === "aging" && (
              <span className="block text-amber-800 dark:text-amber-300">
                Position ancienne
              </span>
            )}
            {freshness === "hidden" && (
              <span className="block">
                Position trop ancienne pour la carte
              </span>
            )}
            {freshness === "unconfigured" && (
              <span className="block">Fraîcheur non disponible</span>
            )}
          </span>
        ) : (
          <span className="mt-1 block text-xs text-current/75">
            {group.live
              ? "En attente de position du référent"
              : "Aucune position disponible"}
          </span>
        )}
      </button>
      {canNavigate && (
        <a
          className="mx-5 mb-3 inline-block text-sm font-semibold text-[#5120b1] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-[#c6b4ff]"
          href={`https://www.google.com/maps/dir/?api=1&destination=${position.latitude},${position.longitude}&travelmode=walking`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Rejoindre le dernier point connu
        </a>
      )}
    </div>
  )
}
