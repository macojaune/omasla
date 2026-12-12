import { useRef, useState } from "react"
import { ArrowRight, ArrowUpRight, Search } from "lucide-react"

import type { PublicGroup } from "@omasla/convex"

export type DirectoryEntry = Pick<PublicGroup, "id" | "title">
export function groupHref(group: DirectoryEntry) {
  return "/map?groupe=" + encodeURIComponent(group.id)
}

function searchKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

export function GroupFinder({ groups }: { groups?: DirectoryEntry[] }) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState<string>()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const key = searchKey(query)
  const matches = groups?.filter((g) => searchKey(g.title).includes(key)) ?? []
  const active = matches.findIndex((g) => g.id === highlight)
  const selection = open ? matches[active] : undefined

  function close() {
    setOpen(false)
    setHighlight(undefined)
  }

  return (
    <form
      role="search"
      action="/map"
      className="mas-finder"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onSubmit={(event) => {
        if (query.trim() === "" && !selection) return
        event.preventDefault()
        const target =
          selection ??
          matches.find((g) => key && searchKey(g.title) === key) ??
          (matches.length === 1 ? matches[0] : undefined)
        if (target) window.location.assign(groupHref(target))
        else {
          setOpen(true)
          input.current?.focus()
        }
      }}
    >
      <div className="mas-field">
        <Search aria-hidden="true" size={23} />
        <input
          id="chercher"
          ref={input}
          type="search"
          autoComplete="off"
          role="combobox"
          aria-label="Chercher un groupe"
          aria-expanded={open}
          aria-controls="resultats"
          aria-autocomplete="list"
          aria-activedescendant={selection && "groupe-" + selection.id}
          placeholder="Chercher un groupe…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setHighlight(undefined)
            setOpen(true)
            if (list.current) list.current.scrollTop = 0
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.preventDefault()
              close()
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault()
              setOpen(true)
              const down = event.key === "ArrowDown"
              const index = down
                ? Math.min(matches.length - 1, active + 1)
                : active < 0
                  ? matches.length - 1
                  : Math.max(0, active - 1)
              setHighlight(matches[index]?.id)
              list.current?.children[index]?.scrollIntoView({
                block: "nearest",
              })
            }
          }}
        />
        <button
          type="submit"
          aria-label={
            query.trim() || selection
              ? "Voir le groupe sur la carte"
              : "Voir la carte"
          }
        >
          <ArrowRight size={25} aria-hidden="true" />
        </button>
      </div>
      <div className="mas-options" hidden={!open}>
        <p role="status" className={matches.length ? "sr-only" : ""}>
          {!groups
            ? "Connexion à l’annuaire…"
            : groups.length === 0
              ? "Aucun groupe référencé pour le moment."
              : matches.length === 0
                ? "Aucun groupe trouvé. Essaie un autre nom."
                : matches.length === 1
                  ? "Un groupe trouvé."
                  : matches.length + " groupes trouvés."}
        </p>
        <ul
          ref={list}
          id="resultats"
          role="listbox"
          aria-label="Groupes de carnaval"
        >
          {matches.map((group) => (
            <li
              key={group.id}
              role="option"
              id={"groupe-" + group.id}
              aria-selected={selection?.id === group.id}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => window.location.assign(groupHref(group))}
            >
              {group.title}
              <ArrowUpRight size={18} aria-hidden="true" />
            </li>
          ))}
        </ul>
        <a href="/map">
          Voir la carte et tous les groupes{" "}
          <ArrowRight aria-hidden="true" size={17} />
        </a>
      </div>
    </form>
  )
}
