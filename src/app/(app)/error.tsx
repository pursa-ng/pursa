"use client"

import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-sm py-20 text-center">
      <h1 className="font-heading text-[22px] font-bold">Something didn&apos;t load</h1>
      <p className="mt-2 text-ink-muted">Check your connection and try again. Nothing you recorded has been lost.</p>
      <Button size="xl" className="mt-6 rounded-xl px-6" onClick={reset}><RotateCcw /> Try again</Button>
    </div>
  )
}
