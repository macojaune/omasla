import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { Parade } from "./_components/parade"

export default function HomePage() {
  const { data, now } = usePublicCatalog()
  return <Parade catalog={data} now={now} />
}
