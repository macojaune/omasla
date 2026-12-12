"use client"

import type { Id } from "@omasla/convex"

import type { CatalogState } from "~/hooks/usePublicCatalog"
import { AddPositionButton } from "./add-position-button"
import { GroupCard } from "./group-card"
import { SponsorBlock } from "./sponsor-block"

interface SidebarProps {
  isOpen: boolean
  selectedGroup: Id<"groups"> | null
  unknownGroup: boolean
  onGroupSelect: (groupId: Id<"groups">) => void
  catalog: CatalogState
}

export function Sidebar({
  isOpen,
  selectedGroup,
  unknownGroup,
  onGroupSelect,
  catalog,
}: SidebarProps) {
  const data = catalog.data
  return (
    <aside
      id="groupes"
      aria-label="Groupes"
      hidden={!isOpen}
      className="flex h-[max(20rem,54dvh)] max-h-[70%] w-full shrink-0 flex-col overflow-y-auto border-t border-current/15 min-[34rem]:h-full min-[34rem]:max-h-full min-[34rem]:w-72 min-[34rem]:border-t-0 min-[34rem]:border-r sm:w-80 lg:w-96"
    >
      {isOpen && (
        <>
          <div className="shrink-0 border-b border-current/15 px-5 py-3 lg:py-4">
            <h2 className="flex items-center gap-3 font-['Mas_Display',sans-serif] text-2xl uppercase">
              Groupes
              {data && (
                <span className="font-sans text-sm font-bold text-[#5120b1] tabular-nums dark:text-[#c6b4ff]">
                  {data.groups.length}
                </span>
              )}
            </h2>
            {!catalog.online && (
              <p
                role="status"
                className="text-xs text-amber-800 dark:text-amber-300"
              >
                {data
                  ? "Hors ligne — dernières données reçues. Les déclarations sont suspendues."
                  : "Connexion au serveur en cours. Les groupes apparaîtront après un premier chargement."}
              </p>
            )}
            {unknownGroup && (
              <p role="status" className="text-sm font-bold">
                Groupe introuvable. Choisis un groupe dans la liste.
              </p>
            )}
            <p className="mt-1 text-xs leading-4 text-current/75">
              L’itinéraire mène au dernier point connu. Le groupe peut avoir
              bougé.
            </p>
          </div>
          <div className="min-h-24 flex-1 divide-y divide-current/15 overflow-y-auto overscroll-contain">
            {!data ? (
              <p className="p-5 text-sm">Chargement des groupes…</p>
            ) : data.groups.length === 0 ? (
              <p className="p-5 text-sm">Aucun groupe référencé.</p>
            ) : (
              data.groups.map((group) => (
                <GroupCard
                  key={group.id}
                  group={group}
                  policy={data.policy}
                  now={catalog.now}
                  isSelected={group.id === selectedGroup}
                  onClick={() => onGroupSelect(group.id)}
                />
              ))
            )}
          </div>
          <div className="shrink-0 border-t border-current/15 px-5 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <SponsorBlock />
            <AddPositionButton catalog={catalog} />
          </div>
        </>
      )}
    </aside>
  )
}
