export function MasBrand({ night = false }: { night?: boolean }) {
  return (
    <a className="mas-brand" href="/" aria-label="Omasla, accueil">
      <img
        src={night ? "/mas/logotype-nuit.svg" : "/mas/logotype-jour.svg"}
        width={552}
        height={132}
        alt="Omasla"
      />
    </a>
  )
}
