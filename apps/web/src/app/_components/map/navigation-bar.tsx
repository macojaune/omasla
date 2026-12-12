"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { AddPositionButton } from "./add-position-button"

export function NavigationBar({ onAdd }: { onAdd: () => void }) {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <header className="om-navigation">
      <a href="/" aria-label="Omasla, accueil" className="om-brand">
        <img
          src="/mas/logotype-jour.svg"
          alt="Omasla"
          width={552}
          height={132}
        />
      </a>
      <button
        className="om-theme"
        type="button"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      >
        <Moon aria-hidden="true" size={20} className="dark:hidden" />
        <Sun aria-hidden="true" size={21} className="hidden dark:block" />
        <span className="sr-only">
          <span className="dark:hidden">Activer le thème sombre</span>
          <span className="hidden dark:block">Activer le thème clair</span>
        </span>
      </button>
      <AddPositionButton onAdd={onAdd} />
    </header>
  )
}
