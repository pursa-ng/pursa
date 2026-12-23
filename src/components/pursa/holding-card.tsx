"use client"

import { Eye, EyeOff } from "lucide-react"
import { Money, useHideBalance } from "@/components/pursa/money"

export function HoldingCard({ kobo, books, line }: { kobo: number; books: number; line: string }) {
  const { hidden, toggle } = useHideBalance()
  return (
    <section className="fold rounded-2xl bg-navy p-5 text-white">
      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <p className="text-sm text-white/75">Holding for your team</p>
          <button type="button" onClick={toggle} aria-pressed={hidden} aria-label={hidden ? "Show balances" : "Hide balances"}
            className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            {hidden ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        </div>
        <p className="mt-2 font-heading text-[34px] leading-none font-bold"><Money kobo={kobo} /></p>
        <p className="mt-3 text-[13px] text-white/75">
          Held for {books} {books === 1 ? "book" : "books"}{line && <> · <span className="text-sky">{line}</span></>}
        </p>
      </div>
    </section>
  )
}
