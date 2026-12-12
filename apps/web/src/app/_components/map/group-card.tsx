import { formatDistance } from "date-fns"
import { fr } from "date-fns/locale"
import {
  ArrowUpRight,
  ChevronRight,
  Clock3,
  Footprints,
  MapPinPlus,
  Radio,
  UsersRound,
} from "lucide-react"

import type { Entry } from "./explorer"

function Monogram({ entry }: { entry: Entry }) {
  return (
    <span aria-hidden="true" className="om-initials" data-color={entry.color}>
      {entry.initials}
    </span>
  )
}

export function GroupRow({
  entry,
  onSelect,
}: {
  entry: Entry
  onSelect: (button: HTMLButtonElement) => void
}) {
  return (
    <button
      className="om-row"
      type="button"
      onClick={(event) => onSelect(event.currentTarget)}
    >
      <Monogram entry={entry} />
      <span className="om-name">
        <strong>{entry.group.title}</strong>
        {entry.point || entry.group.live ? (
          <span className="om-summary" data-live={entry.live}>
            {entry.live && <Radio size={14} aria-hidden="true" />}
            {entry.status}
            {entry.point && " · " + entry.time.toLocaleLowerCase("fr")}
          </span>
        ) : (
          <span className="sr-only">{entry.status}</span>
        )}
      </span>
      <ChevronRight className="om-next" aria-hidden="true" size={19} />
    </button>
  )
}

export function GroupCard({
  entry,
  now,
  onObserve,
}: {
  entry: Entry
  now: number
  onObserve: () => void
}) {
  const { group, point, status, time, source, live, freshness } = entry
  const { position } = group
  return (
    <article className="om-detail" aria-labelledby="om-title">
      <div className="om-identity">
        <Monogram entry={entry} />
        <div>
          <h2 id="om-title">{group.title}</h2>
          <span
            className="om-state"
            data-live={live}
            data-old={freshness === "aging"}
          >
            {live && <Radio aria-hidden="true" size={16} />}
            {status}
          </span>
        </div>
      </div>
      {position && (
        <dl>
          <div>
            <dt>
              <UsersRound size={17} aria-hidden="true" /> Source
            </dt>
            <dd>{source}</dd>
          </div>
          <div>
            <dt>
              <Clock3 size={17} aria-hidden="true" />
              Dernière position
            </dt>
            <dd>
              <time
                dateTime={new Date(
                  position.observedAt ?? position.receivedAt,
                ).toISOString()}
              >
                {time}
              </time>
              <span>
                {formatDistance(
                  position.observedAt ?? position.receivedAt,
                  now,
                  { addSuffix: true, locale: fr },
                )}
              </span>
            </dd>
          </div>
        </dl>
      )}
      {point && (
        <>
          <a
            className="om-walk"
            href={`https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}&travelmode=walking`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Footprints size={21} aria-hidden="true" /> Y aller à pied{" "}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <p>
            Le groupe a pu avancer depuis ce dernier point
            {freshness === "aging" ? ", déjà ancien." : "."}
          </p>
        </>
      )}
      {!point && (
        <p>
          {freshness === "hidden"
            ? "On a retiré le repère pour ne pas t’envoyer au mauvais endroit."
            : "Le repère apparaîtra sur la carte dès qu’une position récente sera disponible."}
        </p>
      )}
      {group.canObserve && !group.live ? (
        <button
          type="button"
          className="om-observe"
          data-primary={!point}
          aria-haspopup="dialog"
          onClick={onObserve}
        >
          <MapPinPlus aria-hidden="true" size={20} /> Je le vois ici
        </button>
      ) : (
        <p>
          {group.live
            ? "Pendant le direct, seul un membre du groupe peut partager sa position."
            : "Le partage de position est indisponible pour ce groupe."}
        </p>
      )}
    </article>
  )
}
