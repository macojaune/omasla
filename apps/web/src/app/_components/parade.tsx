import type { ReactNode } from "react"
import { useRef, useState } from "react"
import {
  ChevronDown,
  ChevronUp,
  Map,
  MapPin,
  Menu,
  Moon,
  Plus,
  Search,
  Smartphone,
  Star,
  UserRound,
  X,
} from "lucide-react"

import type { PublicCatalog } from "@omasla/convex"

import type { Preview } from "./app-preview"
import { AppPreview } from "./app-preview"
import { GroupFinder, groupHref } from "./group-finder"
import { explore } from "./map/explorer"
import { MasBrand } from "./mas-brand"
import { MasFooter } from "./mas-footer"

interface HomeProps {
  catalog?: PublicCatalog
  now: number
  newsletter?: ReactNode
}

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
        <Map size={19} aria-hidden="true" /> Ouvrir la carte
      </a>
      <button
        type="button"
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
        <a href="#appli">L’appli</a>
        <a href="#groupes">Les groupes</a>
        <a href="#participer">Participer</a>
        <a href="#questions">Questions</a>
      </nav>
    </header>
  )
}

function Intro() {
  return (
    <section className="mas-cover" aria-labelledby="titre">
      <div className="mas-heading">
        <div className="mas-place">
          <MapPin size={20} aria-hidden="true" /> Pointe-à-Pitre, Guadeloupe
        </div>
        <h1 id="titre">
          Le carnaval{" "}
          <em>
            en poche<span>.</span>
            <svg viewBox="0 0 400 40" fill="currentColor" aria-hidden="true">
              <path d="M4 29C118 1 270 -7 395 11L381 13L389 16C262 6 136 16 6 37L15 33Z" />
              <path d="M87 36C151 21 319 10 371 24L353 25C268 19 175 28 87 36Z" />
            </svg>
          </em>
        </h1>
        <p>
          Avec l’appli Omasla, retrouve tes groupes préférés sur la carte et
          signale ceux que tu vois passer dans les rues de Pointe-à-Pitre.
        </p>
        <div className="mas-actions">
          <a className="mas-link" href="#appli">
            <Smartphone size={20} aria-hidden="true" /> Découvrir l’appli
          </a>
          <a className="mas-inline" href="#chercher">
            <Search size={19} aria-hidden="true" /> Trouver un groupe
          </a>
        </div>
      </div>
      <div className="mas-cover-art">
        <img
          className="mas-collage"
          src="/mas/mas-en-mouvement.webp"
          alt="Collage de carnaval autour d’un joueur de conque et d’une danseuse à la coiffe madras."
          width={1254}
          height={1254}
          fetchPriority="high"
        />
        <div className="mas-handset">
          <AppPreview screen="map" />
          <span className="mas-sample">Carte d’exemple</span>
        </div>
      </div>
    </section>
  )
}

const features = [
  {
    screen: "tonight",
    icon: Moon,
    label: "Ce soir",
    title: "Qui est déjà dehors ?",
    text: "Repère les groupes en direct et ceux que le public vient de croiser. Les favoris remontent en tête pour que tu les retrouves d’un coup d’œil.",
  },
  {
    screen: "map",
    icon: Map,
    label: "Carte",
    title: "Où les rejoindre ?",
    text: "Touche un nom sur la carte. La fiche précise qui a partagé la position et à quelle heure. Si le point est encore visible, tu peux lancer l’itinéraire à pied.",
  },
  {
    screen: "favorites",
    icon: Star,
    label: "Favoris",
    title: "Tu suis toujours les mêmes ?",
    text: "Dans l’onglet Groupes, touche l’étoile à côté d’un nom. Tu retrouves tes favoris sur ce téléphone, même sans créer de compte.",
  },
  {
    screen: "add",
    icon: Plus,
    label: "Signaler",
    title: "Un groupe passe devant toi ?",
    text: "Appuie sur le bouton +, choisis le groupe et confirme ta position. Les autres spectateurs voient où tu l’as croisé. Il faut être connecté pour publier.",
  },
  {
    screen: "me",
    icon: UserRound,
    label: "Moi",
    title: "Et toi, tu as vu qui ?",
    text: "Dans « Moi », retrouve les groupes que tu as signalés et l’heure de chaque passage. Tu peux aussi suivre les groupes sur la carte sans créer de compte.",
  },
] as const

function Discover({ canSubscribe }: { canSubscribe: boolean }) {
  const [screen, setScreen] = useState<Preview>("tonight")
  const active = features.find((f) => f.screen === screen) ?? features[0]
  return (
    <section id="appli" className="mas-discover" aria-labelledby="appli-titre">
      <div className="mas-feature-copy">
        <span className="mas-kicker">L’appli Omasla</span>
        <h2 id="appli-titre">
          Un soir de <em>mas.</em>
        </h2>
        <div
          className="mas-modes"
          role="group"
          aria-label="Découvrir les fonctions de l’application"
        >
          {features.map(({ screen: mode, label, icon: Icon }) => (
            <button
              type="button"
              key={mode}
              aria-pressed={screen === mode}
              aria-controls="appli-exemple"
              onClick={() => setScreen(mode)}
            >
              <Icon aria-hidden="true" size={18} />
              {label}
            </button>
          ))}
        </div>
        <div
          className="mas-step"
          id="appli-exemple"
          aria-live="polite"
          aria-atomic="true"
        >
          <h3>{active.title}</h3>
          <p>{active.text}</p>
        </div>
        <div className="mas-beta">
          <span>iPhone &amp; Android</span> Bêta en préparation
          {canSubscribe && <a href="#newsletter">Me prévenir à la sortie</a>}
        </div>
      </div>
      <div className="mas-stage">
        <svg
          className="mas-burst"
          viewBox="0 0 480 500"
          aria-hidden="true"
          fill="currentColor"
        >
          <path d="m274 8 8 120 93-96-31 114 106-53-78 102 106-4-100 61 85 48-131 2 96 114-123-56 12 133-74-108-76 102 9-125-127 64 66-105L4 334l94-75L0 212l104-5-65-95 110 43L105 33l99 102Z" />
        </svg>
        <div className="mas-model">
          <AppPreview screen={screen} onScreenChange={setScreen} />
        </div>
        <small>
          Démo interactive · positions fictives
          <a href="https://www.openstreetmap.org/copyright">
            Plan © OpenStreetMap
          </a>
        </small>
      </div>
    </section>
  )
}

function Groups({ catalog, now }: HomeProps) {
  const [all, setAll] = useState(false)
  const { visible, counts } = explore(catalog, now, "", "all")
  const limit = 8
  const toggle = useRef<HTMLButtonElement>(null)
  return (
    <section
      id="groupes"
      className="mas-directory"
      aria-labelledby="annuaire-titre"
    >
      <div className="mas-directory-head">
        <div>
          <span className="mas-kicker">L’annuaire</span>
          <h2 id="annuaire-titre">
            Les groupes{catalog && <sup>{counts.all}</sup>}
          </h2>
        </div>
        <GroupFinder groups={catalog?.groups} />
      </div>
      <p>
        {!catalog
          ? "Chargement des groupes…"
          : counts.all === 0
            ? "Aucun groupe enregistré pour le moment."
            : counts.seen === 0
              ? "Aucun groupe repéré pour le moment. Les fiches restent accessibles."
              : counts.seen === 1
                ? "Un groupe repéré sur la carte."
                : counts.seen + " groupes repérés sur la carte."}
      </p>
      <div className="mas-index" id="liste-groupes">
        {visible
          .slice(0, all ? undefined : limit)
          .map(({ group, initials, color, point, status }) => (
            <a href={groupHref(group)} key={group.id}>
              <span data-color={color} aria-hidden="true">
                {initials}
              </span>
              <strong>{group.title}</strong>
              {point && <small>{status}</small>}
            </a>
          ))}
      </div>
      <div className="mas-group-controls">
        {counts.all > limit && (
          <button
            className="mas-inline"
            aria-expanded={all}
            aria-controls="liste-groupes"
            ref={toggle}
            onClick={() => {
              if (all)
                toggle.current
                  ?.closest("section")
                  ?.scrollIntoView({ block: "start" })
              setAll(!all)
            }}
          >
            {all ? (
              <>
                Réduire la liste <ChevronUp aria-hidden="true" />
              </>
            ) : (
              <>
                Voir les {counts.all} groupes <ChevronDown aria-hidden="true" />
              </>
            )}
          </button>
        )}
        <a href="/map" className="mas-inline">
          <Map size={19} aria-hidden="true" /> Ouvrir la carte
        </a>
      </div>
    </section>
  )
}

function Contribute() {
  return (
    <section
      className="mas-jump"
      id="participer"
      aria-labelledby="participe-titre"
    >
      <figure className="mas-photo">
        <img
          alt="Deux percussionnistes en rouge frappent la peau de leurs tambours avec des bâtons en défilant dans la rue."
          loading="lazy"
          src="/mas/carnaval-2023-mco03907.webp"
          srcSet="/mas/carnaval-2023-mco03907-768.webp 768w, /mas/carnaval-2023-mco03907.webp 1440w"
          sizes="(max-width: 720px) 100vw, max(50vw, 640px)"
          width="1440"
          height="1800"
        />
        <figcaption>
          <a href="https://macojaune.com/series/carnaval-2023?photo=/media/runs/carnaval-2023/insta_mco03907-d55f0c3209">
            © Macojaune · Carnaval 2023
          </a>
        </figcaption>
      </figure>
      <div className="mas-sharing">
        <span className="mas-kicker">Participer</span>
        <h2 id="participe-titre">
          La carte, c’est <em>nous.</em>
        </h2>
        <p>
          Tu entends les tambours au coin de ta rue&nbsp;? Attends de voir le
          groupe, puis indique où il passe. Un seul point suffit pour aider les
          autres à le rejoindre.
        </p>
        <a className="mas-link" href="/map?declaration=1">
          <Plus size={21} aria-hidden="true" />
          Signaler un passage
        </a>
        <div className="mas-member">
          <h3>Tu défiles avec ton groupe&nbsp;?</h3>
          <p>
            Un membre habilité peut partager sa position en direct pendant la
            sortie depuis l’appli. Contacte l’équipe pour organiser l’accès de
            ton groupe.
          </p>
          <a className="mas-inline" href="/contact">
            Demander un accès membre
          </a>
        </div>
      </div>
    </section>
  )
}

const questions = [
  [
    "Je peux suivre les groupes sans l’appli ?",
    "Oui. La carte fonctionne dans ton navigateur, sans compte et sans accès à ta position. Tu peux aussi chercher un groupe par son nom depuis l’annuaire.",
  ],
  [
    "Quand pourrai-je installer l’appli ?",
    "La nouvelle version pour le public se prépare sur iPhone et Android. Les premiers tests passeront par TestFlight et le test interne de Google Play.",
  ],
  [
    "Qui partage les positions ?",
    "Un membre du groupe peut lancer un suivi en direct. Quand ce suivi est arrêté, un spectateur connecté peut signaler un passage depuis la rue. La fiche donne la source et l’heure du dernier point.",
  ],
  [
    "Pourquoi mon groupe n’apparaît-il pas sur la carte ?",
    "Le groupe n’a peut-être pas encore été repéré, ou sa dernière position est trop ancienne. On retire alors son repère pour t’éviter de partir dans la mauvaise direction. Sa fiche reste dans l’annuaire.",
  ],
  [
    "Comment faire référencer mon groupe ?",
    "Indique le nom de ton groupe et comment te joindre dans le formulaire de contact. L’équipe pourra échanger avec toi sur l’ajout de la fiche et le partage en direct.",
  ],
]
function Help() {
  return (
    <section
      className="mas-help"
      id="questions"
      aria-labelledby="questions-titre"
    >
      <div>
        <h2 id="questions-titre">
          Une <em>question ?</em>
        </h2>
        <a className="mas-inline" href="/contact">
          Écrire à l’équipe
        </a>
      </div>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Plus size={23} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Parade(props: HomeProps) {
  return (
    <div className="mas-site">
      <a className="mas-skip" href="#chercher">
        Chercher un groupe
      </a>
      <Navigation />
      <main>
        <Intro />
        <Discover canSubscribe={!!props.newsletter} />
        <Groups {...props} />
        <Contribute />
        <Help />
        <div id="newsletter">
          <div id="newsletter-confirmee" className="mas-confirmation">
            <h2>
              Merci pour ton <em>inscription !</em>
            </h2>
            <p>On te préviendra par e-mail dès que l’appli sera disponible.</p>
          </div>
          {props.newsletter}
        </div>
        <section
          className="mas-partner"
          id="soutenir"
          aria-labelledby="soutenir-titre"
        >
          <h2 id="soutenir-titre">Soutenir Omasla</h2>
          <a className="mas-inline" href="https://tally.so/r/3EvMVo">
            Devenir partenaire
          </a>
        </section>
      </main>
      <MasFooter />
    </div>
  )
}
