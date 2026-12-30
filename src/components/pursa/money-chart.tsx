"use client"

import { useState } from "react"
import { formatNaira, useHideBalance } from "@/components/pursa/money"

/** Six months of Money in vs Money out, as paired bars. */
export function MoneyChart({ months }: { months: { label: string; in: number; out: number }[] }) {
  const { hidden } = useHideBalance()
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...months.flatMap((m) => [m.in, m.out]))
  const H = 160
  if (months.every((m) => m.in === 0 && m.out === 0)) {
    return (
      <div className="flex h-[190px] flex-col items-center justify-center rounded-xl bg-surface-muted/40 text-center">
        <div className="flex items-end gap-1.5 opacity-40">
          {[28, 44, 36, 60, 48, 72].map((h, i) => <span key={i} className={`w-3 rounded-t ${i % 2 ? "bg-money-out" : "bg-money-in"}`} style={{ height: h }} />)}
        </div>
        <p className="mt-4 text-[14px] font-semibold">No money recorded yet</p>
        <p className="mt-1 text-[12px] text-ink-muted">Your monthly money in and out will chart here.</p>
      </div>
    )
  }
  return (
    <div>
      <div className="flex h-[190px] items-end gap-3 sm:gap-5">
        {months.map((m, i) => (
          <div key={m.label} className="relative flex flex-1 flex-col items-center gap-2" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && !hidden && (
              <div className="absolute bottom-full z-10 mb-1 w-max rounded-lg border bg-popover px-3 py-2 text-[12px] shadow-lg">
                <p className="font-semibold">{m.label}</p>
                <p className="text-money-in">In {formatNaira(m.in)}</p>
                <p className="text-money-out">Out {formatNaira(m.out)}</p>
              </div>
            )}
            <div className="flex w-full items-end justify-center gap-1" style={{ height: H }}>
              <div className="w-full max-w-5 rounded-t-md bg-money-in transition-[height] duration-500" style={{ height: Math.max(3, (m.in / max) * H) }} />
              <div className="w-full max-w-5 rounded-t-md bg-money-out/85 transition-[height] duration-500" style={{ height: Math.max(3, (m.out / max) * H) }} />
            </div>
            <span className="text-[12px] text-ink-muted">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-[12px] text-ink-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-money-in" /> Money in</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-money-out/85" /> Money out</span>
      </div>
    </div>
  )
}
