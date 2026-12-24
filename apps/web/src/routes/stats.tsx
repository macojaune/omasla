import { createFileRoute } from "@tanstack/react-router"

import { MasBrand } from "~/app/_components/mas-brand"
import { MasFooter } from "~/app/_components/mas-footer"
import { Calendar, Groups, Replay } from "~/app/stats/charts"
import statsCss from "~/app/stats/stats.css?url"

export const Route = createFileRoute("/stats")({
  head: () => ({
    links: [{ rel: "stylesheet", href: statsCss }],
    meta: [
      { title: "Le carnaval 2026 en chiffres · O Mas La" },
      {
        name: "description",
        content:
          "Rejoue deux soirées à Pointe-à-Pitre et retrouve les groupes signalés sur O Mas La du 4 janvier au 18 février 2026.",
      },
    ],
  }),
  component: Stats,
})
function Stats() {
  return (
    <div className="mas-site">
      <nav className="mas-nav" aria-label="Navigation principale">
        <MasBrand />
        <a href="/map" className="mas-link mas-map-link ml-auto">
          Voir la carte
        </a>
      </nav>
      <main className="stats">
        <header>
          <b>Guadeloupe · 4 janvier au 18 février 2026</b>
          <h1>
            Le carnaval
            <br />
            en chiffres
          </h1>
          <p>
            28 groupes signalés sur O Mas La. Le 25 janvier, on en a vu 17 sur
            la carte en une seule journée.
          </p>
        </header>
        <Calendar />
        <Replay />
        <Groups />
        <p>
          Source : signalements reçus par O Mas La en 2026. Seuls les groupes
          identifiés sont comptés. Ces chiffres décrivent l’utilisation de
          l’application. Un groupe peut avoir défilé sans apparaître sur la
          carte.
        </p>
      </main>
      <MasFooter />
    </div>
  )
}
