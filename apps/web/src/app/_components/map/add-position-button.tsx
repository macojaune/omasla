"use client"

import { useState } from "react"
import { MapPin } from "lucide-react"

import { Button } from "@omasla/ui/button"

import type { CatalogState } from "~/hooks/usePublicCatalog"
import { AddPositionDialog } from "./add-position-dialog"

export function AddPositionButton({ catalog }: { catalog: CatalogState }) {
  const [isDialogOpen, setDialogOpen] = useState(false)
  return (
    <>
      <Button
        size="lg"
        className="h-12 w-full rounded-full bg-[#c6b4ff] px-3 font-bold text-[#161318] shadow-none hover:bg-[#d5c9ff] focus-visible:ring-2 focus-visible:ring-[#5120b1] focus-visible:ring-offset-2 dark:focus-visible:ring-[#faf6ea] dark:focus-visible:ring-offset-[#1e1b21]"
        onClick={() => setDialogOpen(true)}
      >
        <MapPin aria-hidden="true" className="mr-2 h-5 w-5" /> Ajouter une
        position
      </Button>
      <AddPositionDialog
        isOpen={isDialogOpen}
        onOpenChange={setDialogOpen}
        catalog={catalog}
      />
    </>
  )
}
