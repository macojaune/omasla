import { usePublicCatalog } from "~/hooks/usePublicCatalog"
import { Parade } from "./_components/parade"

export default function HomePage() {
  const { data } = usePublicCatalog()
  return <Parade groups={data?.groups} />
}
