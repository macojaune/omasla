"use client"

import { useEffect, useRef } from "react"
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  List,
  MapPinOff,
  Minus,
  Search,
  X,
} from "lucide-react"

import type { PublicGroup } from "@omasla/convex"

import type { Filter, Results } from "./explorer"
import type { CatalogState } from "~/hooks/usePublicCatalog"
import { GroupCard, GroupRow } from "./group-card"
import { SponsorBlock } from "./sponsor-block"

export type Panel = "closed" | "open" | "large"

interface SidebarProps {
  panel: Panel
  setPanel: (state: Panel) => void
  results: Results
  query: string
  onQuery: (value: string) => void
  filter: Filter
  onFilter: (filter: Filter) => void
  unknownGroup: boolean
  onGroupSelect: (id?: PublicGroup["id"]) => void
  onObserve: () => void
  catalog: CatalogState
}

const filters = [
  ["all", "Tous"],
  ["seen", "Repérés"],
  ["live", "En direct"],
] as const

export function Sidebar({
  panel,
  setPanel,
  results,
  query,
  onQuery,
  filter,
  onFilter,
  unknownGroup,
  onGroupSelect,
  onObserve,
  catalog,
}: SidebarProps) {
  const { selected, visible, counts } = results
  const input = useRef<HTMLInputElement>(null)
  const directory = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const top = useRef<number | null>(null)
  const dragged = useRef(false)
  const returnTo = useRef<HTMLButtonElement | HTMLInputElement>(null)
  const wasSelected = useRef<string | undefined>(undefined)
  const open = panel !== "closed"
  const large = panel === "large"
  const detail = selected?.group.id
  useEffect(() => {
    if (!open) return
    if (detail) back.current?.focus({ preventScroll: true })
    else if (wasSelected.current)
      (returnTo.current ?? toggle.current)?.focus({ preventScroll: true })
    wasSelected.current = detail
  }, [open, detail])
  useEffect(() => {
    if (directory.current) directory.current.scrollTop = 0
  }, [filter, query])
  const noMatches = query.trim() && counts.all === 0
  function reset() {
    onFilter("all")
    onQuery("")
    input.current?.focus()
  }

  return (
    <aside
      id="groupes"
      aria-label="Groupes"
      className="om-panel"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        event.preventDefault()
        if (selected) onGroupSelect()
        else if (query) reset()
        else {
          setPanel("closed")
          toggle.current?.focus()
        }
      }}
    >
      <div className="om-panel-head">
        <button
          type="button"
          className="om-grip"
          aria-label={large ? "Réduire le panneau" : "Agrandir le panneau"}
          aria-expanded={large}
          onClick={(e) => {
            if (!e.detail || !dragged.current)
              setPanel(large ? "open" : "large")
          }}
          onPointerDown={(e) => {
            dragged.current = false
            top.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerCancel={() => {
            top.current = null
          }}
          onPointerUp={(e) => {
            if (top.current === null) return
            const dy = e.clientY - top.current
            top.current = null
            if (Math.abs(dy) < 25) return
            dragged.current = true
            setPanel(dy < 0 ? "large" : large ? "open" : "closed")
          }}
        >
          {large ? (
            <ChevronDown size={18} aria-hidden="true" />
          ) : (
            <ChevronUp size={18} aria-hidden="true" />
          )}
        </button>
        {selected && open && (
          <button
            ref={back}
            type="button"
            className="om-back"
            onClick={() => onGroupSelect()}
          >
            <ArrowLeft aria-hidden="true" size={19} /> Groupes
          </button>
        )}
        <h1 className={selected && open ? "sr-only" : undefined}>
          Carte des groupes
        </h1>
        <button
          ref={toggle}
          type="button"
          className="om-fold"
          aria-controls="om-body"
          aria-expanded={open}
          aria-label="Afficher ou masquer les groupes"
          onClick={() => setPanel(open ? "closed" : "open")}
        >
          {open ? (
            <Minus size={20} aria-hidden="true" />
          ) : (
            <>
              <List size={20} aria-hidden="true" />{" "}
              {selected?.group.title ?? "Groupes"}
            </>
          )}
        </button>
      </div>
      <div id="om-body" hidden={!open}>
        {!catalog.online && (
          <p role="status" className="om-notice">
            {catalog.data
              ? "Hors ligne. Derniers points reçus, partage suspendu."
              : "Connexion à l’annuaire…"}
          </p>
        )}
        {selected && (
          <GroupCard entry={selected} now={catalog.now} onObserve={onObserve} />
        )}
        <div className="om-list" hidden={!!selected}>
          <div className="om-search">
            <Search size={20} aria-hidden="true" />
            <input
              ref={input}
              type="search"
              autoComplete="off"
              placeholder="Chercher un groupe"
              aria-label="Chercher un groupe"
              value={query}
              onFocus={() => setPanel("large")}
              onChange={(event) => onQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                if (
                  event.key === "Enter" &&
                  visible.length === 1 &&
                  visible[0]
                ) {
                  // The detail moves focus to Back. Do not activate it with the same Enter.
                  event.preventDefault()
                  returnTo.current = event.currentTarget
                  onGroupSelect(visible[0].group.id)
                  return
                }
                if (event.key === "ArrowDown") {
                  event.preventDefault()
                  directory.current?.querySelector("button")?.focus()
                }
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => {
                  onQuery("")
                  input.current?.focus()
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
          <div
            className="om-filters"
            role="group"
            aria-label="Filtrer les groupes"
          >
            {filters.map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={filter === id}
                onClick={() => onFilter(id)}
              >
                {label} {catalog.data && <span>{counts[id]}</span>}
              </button>
            ))}
          </div>
          <div className="om-directory" ref={directory}>
            {unknownGroup && (
              <p role="status" className="om-notice">
                Groupe introuvable. Choisis un groupe dans la liste.
              </p>
            )}
            {catalog.data && (
              <div role="status">
                <span className="sr-only">{visible.length} résultats</span>
                {visible.length === 0 ? (
                  <div className="om-none">
                    <MapPinOff aria-hidden="true" size={26} />
                    <p>
                      {!catalog.data.groups.length
                        ? "Aucun groupe référencé pour l’instant."
                        : noMatches
                          ? "Aucun groupe ne correspond à ta recherche."
                          : filter === "live"
                            ? "Aucun direct pour le moment."
                            : "Pas de position récente pour le moment."}
                    </p>
                    {(query || filter !== "all") && (
                      <button type="button" onClick={reset}>
                        Voir tous les groupes
                      </button>
                    )}
                  </div>
                ) : (
                  !counts.seen && (
                    <p className="om-quiet">
                      <MapPinOff aria-hidden="true" size={17} />{" "}
                      {query
                        ? "Pas de position récente pour cette recherche."
                        : "Aucun groupe repéré pour le moment."}
                    </p>
                  )
                )}
              </div>
            )}
            {visible.map((entry) => (
              <GroupRow
                key={entry.group.id}
                entry={entry}
                onSelect={(button) => {
                  returnTo.current = button
                  onGroupSelect(entry.group.id)
                }}
              />
            ))}
            <SponsorBlock />
          </div>
        </div>
      </div>
    </aside>
  )
}
