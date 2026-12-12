"use client"

import { List } from "lucide-react"

import { MasBrand } from "~/app/_components/mas-brand"

export function NavigationBar({
  isOpen,
  toggleSidebar,
}: {
  isOpen: boolean
  toggleSidebar: () => void
}) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-5 bg-[#131116] px-4 text-[#faf6ea] md:px-6">
      <MasBrand />
      <h1 className="sr-only border-white/25 font-['Mas_Display',sans-serif] text-xl uppercase sm:not-sr-only sm:border-l sm:pl-5">
        La carte
      </h1>
      <button
        type="button"
        aria-label="Afficher ou masquer les groupes"
        aria-expanded={isOpen}
        aria-controls="groupes"
        className="ml-auto flex min-h-11 items-center gap-2 rounded-full border border-white/35 px-4 text-sm font-bold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6b4ff] aria-expanded:border-[#c6b4ff] aria-expanded:bg-[#c6b4ff] aria-expanded:text-[#161318]"
        onClick={toggleSidebar}
      >
        <List aria-hidden="true" size={18} />
        Groupes
      </button>
    </header>
  )
}
