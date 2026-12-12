import { useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Map,
  Menu,
  X,
} from "lucide-react"

import type { DirectoryEntry } from "./group-finder"
import { GroupFinder, groupHref } from "./group-finder"
import { MasBrand } from "./mas-brand"
import { MasFooter } from "./mas-footer"

function Navigation() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <header
      className="mas-nav"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false)
          trigger.current?.focus()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <MasBrand />
      <a href="/map" className="mas-link mas-map-link">
        <Map size={19} aria-hidden="true" /> Voir la carte
      </a>
      <button
        className="mas-menu"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-controls="menu-site"
        aria-expanded={open}
        ref={trigger}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav
        id="menu-site"
        data-open={open}
        aria-label="Navigation principale"
        onClick={() => setOpen(false)}
      >
        <a href="#chercher">Les groupes</a>
        <a href="#appli">L’appli</a>
        <a href="#soutenir">Soutenir</a>
      </nav>
    </header>
  )
}

function Darse() {
  return (
    <div className="mas-scenery">
      <div className="mas-city">
        <img
          className="mas-darse"
          src="/mas/darse-night-halle.webp"
          width={1536}
          height={1024}
          fetchPriority="high"
          alt="Illustration de la Darse et de la place de la Victoire, à Pointe-à-Pitre, la nuit."
        />
        <svg
          className="mas-track"
          aria-hidden="true"
          viewBox="0 0 1536 1024"
          fill="none"
        >
          <path
            d="M512 626Q582 581 601 585L835 633Q873 641 895 629L1010 577Q1051 554 1081 563L1179 584Q1202 589 1223 577L1459 439"
            stroke="#ff583c"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="12 16"
          />
          <ellipse
            cx="1043"
            cy="559"
            rx="51"
            ry="14"
            fill="#ff5034"
            opacity=".37"
          />
          <ellipse
            cx="1043"
            cy="559"
            rx="31"
            ry="9"
            stroke="#ffefdb"
            strokeWidth="4"
          />
        </svg>
        <img
          aria-hidden="true"
          className="mas-marker"
          src="/mas/signe-nuit.svg"
          alt=""
          width={120}
          height={132}
        />
        <div className="mas-note" aria-hidden="true">
          La Darse
          <svg viewBox="0 0 160 68" fill="none">
            <path
              d="M4 13Q75 86 149 8M116 13Q137 12 151 5L146 36"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}

function Flower() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      aria-hidden="true"
    >
      <path d="M20 0V40M0 20H40M6 6L34 34M34 6L6 34" />
    </svg>
  )
}

function ParadeStrip({ groups }: { groups?: DirectoryEntry[] }) {
  const strip = useRef<HTMLDivElement>(null)
  function shift(direction: number) {
    const node = strip.current
    if (!node) return
    const end = node.scrollWidth - node.clientWidth
    let x = node.scrollLeft + direction * node.clientWidth * 0.7
    if (direction > 0 && node.scrollLeft >= end - 1) x = 0
    if (direction < 0 && node.scrollLeft <= 1) x = end
    node.scrollTo({ left: x })
  }
  return (
    <nav className="mas-strip" aria-label="Annuaire des groupes" id="groupes">
      <div ref={strip} className="mas-names">
        {groups?.length ? (
          groups.map((group) => (
            <a key={group.id} href={groupHref(group)}>
              <Flower />
              {group.title}
            </a>
          ))
        ) : (
          <a href="/map">
            <Flower />
            Carnaval de Guadeloupe
            <Flower />
            Pointe-à-Pitre
            <Flower />
            Omasla
          </a>
        )}
      </div>
      {groups && groups.length > 1 && (
        <div className="mas-controls">
          <button aria-label="Groupes précédents" onClick={() => shift(-1)}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <button aria-label="Groupes suivants" onClick={() => shift(1)}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  )
}

const guide = [
  [
    "Où est passé mon groupe ?",
    "Cherche son nom et ouvre sa fiche sur la carte. Vérifie l’heure du dernier point avant de partir. Le groupe a peut-être déjà tourné au coin de la rue.",
  ],
  [
    "Qui partage les positions ?",
    "Un membre habilité peut diffuser la position de son groupe. En dehors du direct, une personne dans la rue peut aussi signaler le groupe qu’elle voit passer. La fiche précise d’où vient l’information.",
  ],
  [
    "Pourquoi la carte est-elle vide ?",
    "On retire les repères trop anciens pour t’éviter un déplacement inutile. Les groupes restent dans l’annuaire, même quand personne n’a partagé leur position récemment.",
  ],
]

export function Parade({ groups }: { groups?: DirectoryEntry[] }) {
  return (
    <div className="mas-site">
      <a className="mas-skip" href="#chercher">
        Chercher un groupe
      </a>
      <Navigation />
      <main>
        <section className="mas-poster" aria-labelledby="titre">
          <Darse />
          <div className="mas-copy">
            <h1 id="titre">
              <span>Il est où,</span>{" "}
              <em>
                ton mas&nbsp;?
                <svg
                  aria-hidden="true"
                  viewBox="0 0 370 36"
                  fill="currentColor"
                >
                  <path d="M3 20Q148-5 359 6L350 10L365 13Q164 11 8 30L15 25L3 25Z" />
                  <path d="M82 34Q219 15 329 19Q237 22 107 36Z" />
                </svg>
              </em>
            </h1>
            <p>
              Retrouve les groupes du carnaval de Guadeloupe dans les rues de
              Pointe-à-Pitre.
            </p>
            <GroupFinder groups={groups} />
          </div>
        </section>
        <ParadeStrip groups={groups} />
        <section className="mas-guide" aria-labelledby="appli-titre">
          <div>
            <h2 id="appli-titre">
              Le mas se vit <em>ensemble.</em>
            </h2>
            <p>
              Depuis la rue, suis les groupes sur la carte sans créer de compte.
              Si tu en vois passer un, connecte-toi pour partager sa position.
            </p>
            <div className="mas-faq">
              {guide.map(([title, text]) => (
                <details key={title}>
                  <summary>
                    {title}
                    <ChevronDown size={20} aria-hidden="true" />
                  </summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </div>
          <article className="mas-member" id="appli">
            <div className="mas-stamps" aria-hidden="true">
              <img
                src="/mas/stamp-community.webp"
                alt=""
                width={483}
                height={344}
                loading="lazy"
              />
              <img
                src="/mas/stamp-drum.webp"
                alt=""
                width={490}
                height={344}
                loading="lazy"
              />
            </div>
            <h3>Tu défiles avec ton groupe ?</h3>
            <p>
              L’appli iPhone permet aux membres habilités de diffuser la
              position de leur groupe. La version grand public pour iPhone et
              Android est en préparation.
            </p>
            <a
              className="mas-text-link"
              href="https://apps.apple.com/fr/app/o-mas-la/id6740550162"
            >
              L’appli des membres sur l’App Store{" "}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </article>
        </section>
        <section
          className="mas-partner"
          id="soutenir"
          aria-labelledby="soutenir-titre"
        >
          <Flower />
          <div>
            <h2 id="soutenir-titre">Soutiens Omasla</h2>
            <p>Aide-nous à garder la carte gratuite pour tout le monde.</p>
          </div>
          <a className="mas-link" href="https://tally.so/r/3EvMVo">
            Devenir partenaire <ArrowUpRight size={20} aria-hidden="true" />
          </a>
        </section>
      </main>
      <MasFooter />
    </div>
  )
}
