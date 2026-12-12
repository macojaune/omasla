import { useTheme } from "next-themes"

import { MasBrand } from "./mas-brand"

export function MasFooter() {
  const { theme, setTheme } = useTheme()
  return (
    <footer className="mas-footer">
      <MasBrand night />
      <nav aria-label="Liens utiles">
        <a href="/contact">Contact</a>
        <a href="/politique-de-confidentialite">Confidentialité</a>
        <a href="/suppression-de-compte">Supprimer mon compte</a>
        <a href="/mentions-legales">Mentions légales</a>
      </nav>
      <div className="mas-colophon">
        <span>
          Omasla par <a href="https://marvinl.com">MarvinL.com</a>
        </span>
        <a href="https://www.openstreetmap.org/copyright">
          © les contributeurs OpenStreetMap
        </a>
        <label>
          Thème de la carte
          <select
            value={theme ?? "system"}
            onChange={(event) => setTheme(event.target.value)}
          >
            <option value="system">Système</option>
            <option value="light">Clair</option>
            <option value="dark">Sombre</option>
          </select>
        </label>
      </div>
    </footer>
  )
}
