"use client"

import { Eye, EyeOff } from "lucide-react"
import { Money, useHideBalance } from "@/components/pursa/money"

export function HoldingCard({ kobo, books, line }: { kobo: number; books: number; line: string }) {
  const { hidden, toggle } = useHideBalance()
  return (
    <section className="fold relative rounded-3xl bg-navy p-6 text-white shadow-[0_12px_32px_-12px_rgba(3,52,115,0.55)]">
      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-medium text-white/75">Holding for your team</p>
          <button type="button" onClick={toggle} aria-pressed={hidden} aria-label={hidden ? "Show balances" : "Hide balances"}
            className="grid size-9 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
            {hidden ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        </div>
        <p className="mt-3 font-heading text-[38px] leading-none font-bold tracking-tight lg:text-[44px]"><Money kobo={kobo} /></p>
        <p className="mt-4 text-[13px] text-white/75">
          Held for {books} {books === 1 ? "book" : "books"}{line && <> · <span className="font-semibold text-sky">{line}</span></>}
        </p>
      </div>
    </section>
  )
}
