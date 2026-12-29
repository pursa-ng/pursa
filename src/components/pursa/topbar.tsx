"use client"

import Link from "next/link"
import { Bell, Eye, EyeOff } from "lucide-react"
import { Mark } from "@/components/pursa/logo"
import { useHideBalance } from "@/components/pursa/money"
import { UserMenu } from "@/components/pursa/user-menu"
import { cn } from "@/lib/utils"

export function TopBar({ teamName, userName, attention, showAlerts }: { teamName: string; userName: string; attention: number; showAlerts: boolean }) {
  const { hidden, toggle } = useHideBalance()
  const today = new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })
  const btn = "relative grid size-10 place-items-center rounded-full border bg-card text-ink-muted transition-colors hover:text-ink"
  return (
    <header className="sticky top-0 z-20 border-b border-transparent bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 lg:h-[72px] lg:px-10">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 lg:hidden">
          <Mark className="h-[22px] dark:hidden" />
          <Mark onDark className="hidden h-[22px] dark:block" />
          <span className="truncate text-[15px] font-bold">{teamName}</span>
        </Link>
        <p className="hidden text-sm text-ink-muted lg:block">{today}</p>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={toggle} className={btn} aria-pressed={hidden} aria-label={hidden ? "Show balances" : "Hide balances"} title={hidden ? "Show balances" : "Hide balances"}>
            {hidden ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
          {showAlerts && (
            <Link href="/attention" className={btn} aria-label={`Needs attention${attention ? `: ${attention}` : ""}`}>
              <Bell className="size-[18px]" />
              {attention > 0 && <span className={cn("absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-money-out px-1 text-[10px] font-bold text-white ring-2 ring-background")}>{attention}</span>}
            </Link>
          )}
          <div className="lg:hidden"><UserMenu name={userName} compact /></div>
        </div>
      </div>
    </header>
  )
}
