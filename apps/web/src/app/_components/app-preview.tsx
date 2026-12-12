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

export type Preview = "map" | "tonight" | "favorites" | "add"

// Example outing for the illustrated phone only. Never feed these into the public catalog.
const example = [
  ["AKIYO", "En direct", "A"],
  ["MAS A WOBÈ", "Vu il y a 2 min", "MW"],
  ["VOUKOUM", "Vu il y a 4 min", "V"],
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
      <span className="demo-credit">© OpenStreetMap</span>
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

export function AppPreview({ screen }: { screen: Preview }) {
  return (
    <div className="demo-phone" aria-hidden="true">
      <div className="demo-glass">
        <div className="demo-bar">
          19:42 <i />
          <Signal />
          <Wifi />
          <BatteryFull />
        </div>
        <div className="demo-display" key={screen}>
          {screen === "map" || screen === "add" ? (
            <PreviewMap add={screen === "add"} />
          ) : (
            <PreviewList favorites={screen === "favorites"} />
          )}
        </div>
        <div className="demo-tabs" data-screen={screen}>
          <span>
            <Map />
            Carte
          </span>
          <span>
            <Moon />
            Ce soir
          </span>
          <span>
            <Plus />
          </span>
          <span>
            <UsersRound />
            Groupes
          </span>
          <span>
            <UserRound />
            Moi
          </span>
        </div>
      </div>
    </div>
  )
}
