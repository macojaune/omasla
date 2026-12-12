function Logo({ compact }: { compact: boolean }) {
  const name = compact ? "carre" : "bascule"
  const file = "/mas/" + name + ".svg"
  return (
    <svg
      className={"mas-" + name}
      viewBox={compact ? "40 45 1180 1180" : "-6 124 1534 724"}
      fillRule="evenodd"
      aria-hidden="true"
    >
      {!compact && <use href={file + "#encre"} fill="var(--omasla-encre)" />}
      <use href={file + "#o"} fill="var(--omasla-o)" />
      <use href={file + "#mas"} fill="var(--omasla-mas)" />
      <use href={file + "#la"} fill="var(--omasla-la)" />
    </svg>
  )
}

export function MasBrand() {
  return (
    <a className="mas-brand" href="/" aria-label="Omasla, accueil">
      <Logo compact />
      <Logo compact={false} />
    </a>
  )
}
