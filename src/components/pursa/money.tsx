"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { cn } from "@/lib/utils"

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })

export function formatNaira(kobo: number) {
  return naira.format(kobo / 100).replace("NGN", "₦")
}

type HideCtx = { hidden: boolean; toggle: () => void }
const HideBalanceContext = createContext<HideCtx>({ hidden: false, toggle: () => {} })

/** One switch hides every amount in the app: Holding, branches, approvals, Books vs bank. */
export function HideBalanceProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    try {
      setHidden(localStorage.getItem("pursaHide") === "1")
    } catch {}
  }, [])
  const toggle = useCallback(() => {
    setHidden((h) => {
      try {
        localStorage.setItem("pursaHide", h ? "0" : "1")
      } catch {}
      return !h
    })
  }, [])
  return <HideBalanceContext.Provider value={{ hidden, toggle }}>{children}</HideBalanceContext.Provider>
}

export const useHideBalance = () => useContext(HideBalanceContext)

type Tone = "plain" | "in" | "out" | "auto"

/** Every amount goes through this so hide-balance covers the whole app. Amounts are in kobo. */
export function Money({
  kobo,
  tone = "plain",
  signed = false,
  className,
}: {
  kobo: number
  tone?: Tone
  signed?: boolean
  className?: string
}) {
  const { hidden } = useHideBalance()
  const t = tone === "auto" ? (kobo < 0 ? "out" : "in") : tone
  const sign = signed ? (kobo < 0 ? "− " : "+ ") : kobo < 0 ? "− " : ""
  return (
    <span
      className={cn(
        "tabular whitespace-nowrap",
        t === "in" && "text-money-in",
        t === "out" && "text-money-out",
        className
      )}
    >
      {hidden ? "₦••••••" : sign + formatNaira(Math.abs(kobo))}
    </span>
  )
}
