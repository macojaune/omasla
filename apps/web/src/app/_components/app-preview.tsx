import {
  BatteryFull,
  ChevronRight,
  LocateFixed,
  Map,
  MapPin,
  Moon,
  Plus,
  Radio,
  Search,
  Signal,
  Star,
  UserRound,
  UsersRound,
  Wifi,
} from "lucide-react"

const tabs = [
  { screen: "map", label: "Carte", icon: Map },
  { screen: "tonight", label: "Ce soir", icon: Moon },
  { screen: "add", label: "Signaler", icon: Plus },
  { screen: "favorites", label: "Groupes", icon: UsersRound },
  { screen: "me", label: "Moi", icon: UserRound },
] as const

export type Preview = (typeof tabs)[number]["screen"]

// Example outing for the illustrated phone only. Never feed these into the public catalog.
const example = [
  ["AKIYO", "En direct", "A"],
  ["MAS A WOBÈ", "Vu il y a 2 min", "MW", "19:40"],
  ["VOUKOUM", "Vu il y a 4 min", "V", "19:38"],
] as const

function PreviewList({ favorites }: { favorites: boolean }) {
  return (
    <div className="demo-list">
      <strong>{favorites ? "Groupes" : "Ce soir"}</strong>
      {favorites ? (
        <>
          <div className="demo-find">
            <Search /> Chercher un groupe
          </div>
          <b>
            <Star /> Mes favoris
          </b>
        </>
      ) : (
        <>
          <small>À POINTE-À-PITRE</small>
          <p>3 groupes repérés</p>
          <b>
            <Radio /> En direct
          </b>
        </>
      )}
      {example.map(([name, time, initials], i) => (
        <div key={name}>
          {i === 1 && <b>{favorites ? "Tous les groupes" : "Vus récemment"}</b>}
          <div className="demo-row">
            <i>{initials}</i>
            <span>
              {name}
              <small>{time}</small>
            </span>
            {favorites ? (
              <Star fill={i === 0 ? "currentColor" : "none"} />
            ) : (
              <ChevronRight />
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function PreviewMap({ add }: { add: boolean }) {
  return (
    <div className="demo-map">
      <div className="demo-find">
        <Search /> Chercher un groupe
      </div>
      <div className="demo-filters">
        <span>En direct · 1</span>
        <span>Vus récemment · 2</span>
      </div>
      {example.map(([name]) => (
        <span className="demo-pin" key={name}>
          {name}
        </span>
      ))}
      <LocateFixed className="demo-locate" />
      {add ? (
        <div className="demo-add">
          <b>Ajouter une position</b>
          <p>Quel groupe vois-tu ?</p>
          <div className="demo-row">
            <i>V</i>VOUKOUM <ChevronRight />
          </div>
          <strong>
            <MapPin /> Utiliser ma position
          </strong>
        </div>
      ) : (
        <div className="demo-row demo-card">
          <i>A</i>
          <span>
            AKIYO<small>En direct</small>
          </span>
          <ChevronRight />
        </div>
      )}
    </div>
  )
}

function PreviewProfile() {
  return (
    <div className="demo-list demo-profile">
      <strong>Moi</strong>
      <b>
        <UserRound /> Mon compte
      </b>
      <p>Camille</p>
      <b>
        <MapPin /> Mes ajouts
      </b>
      {example.map(([name, , initials, observedAt]) =>
        observedAt ? (
          <div className="demo-row" key={name}>
            <i>{initials}</i> {name} <time>{observedAt}</time>
          </div>
        ) : null,
      )}
    </div>
  )
}

interface AppPreviewProps {
  screen: Preview
  onScreenChange?: (screen: Preview) => void
}

export function AppPreview({ screen, onScreenChange }: AppPreviewProps) {
  const hasMap = screen === "map" || screen === "add"
  return (
    <div className="demo-phone" aria-hidden={!onScreenChange}>
      <div className="demo-glass">
        <div className="demo-bar" aria-hidden="true">
          19:42 <i />
          <Signal />
          <Wifi />
          <BatteryFull />
        </div>
        <div className="demo-display" key={screen} aria-hidden="true">
          {hasMap ? (
            <PreviewMap add={screen === "add"} />
          ) : screen === "me" ? (
            <PreviewProfile />
          ) : (
            <PreviewList favorites={screen === "favorites"} />
          )}
        </div>
        {hasMap &&
          (onScreenChange ? (
            <a
              className="demo-credit"
              href="https://www.openstreetmap.org/copyright"
            >
              © OpenStreetMap
            </a>
          ) : (
            <span className="demo-credit">© OpenStreetMap</span>
          ))}
        <div
          className="demo-tabs"
          role={onScreenChange ? "group" : undefined}
          aria-label={onScreenChange ? "Navigation dans la démo" : undefined}
        >
          {tabs.map(({ screen: mode, label, icon: Icon }) => {
            const content = (
              <>
                <Icon
                  aria-hidden="true"
                  className={mode === "add" ? "demo-plus" : undefined}
                />
                {mode !== "add" && label}
              </>
            )
            return onScreenChange ? (
              <button
                key={mode}
                type="button"
                aria-label={mode === "add" ? label : undefined}
                aria-pressed={screen === mode}
                aria-controls="appli-exemple"
                onClick={() => onScreenChange(mode)}
              >
                {content}
              </button>
            ) : (
              <span key={mode} data-active={screen === mode}>
                {content}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
