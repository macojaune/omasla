import { Plus } from "lucide-react"

export function AddPositionButton({ onAdd }: { onAdd: () => void }) {
  return (
    <button
      type="button"
      className="om-add"
      aria-label="Ajouter une position"
      aria-haspopup="dialog"
      onClick={onAdd}
    >
      <Plus size={21} strokeWidth={2.8} aria-hidden="true" />
      <span>
        Ajouter<span className="hidden sm:inline"> une position</span>
      </span>
    </button>
  )
}
