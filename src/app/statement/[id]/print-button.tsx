"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"

export function PrintButton() {
  return (
    <Button size="xl" className="rounded-xl" onClick={() => window.print()}>
      <Download /> Save as PDF
    </Button>
  )
}
