"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Lockup } from "@/components/pursa/logo"
import { NAV, isActive } from "@/components/pursa/nav-items"
import { cn } from "@/lib/utils"

export function Sidebar({ teamName, userName, attention }: { teamName: string; userName: string; attention: number }) {
  const path = usePathname()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-surface lg:flex">
      <div className="px-6 pt-7 pb-6">
        <Lockup className="h-7 dark:hidden" />
        <Lockup onDark className="hidden h-7 dark:block" />
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href)
          return (
            <Link key={href} href={href}
              className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium",
                active ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-muted hover:text-ink")}>
              <Icon className="size-[18px]" strokeWidth={active ? 2.4 : 2} />
              <span className="flex-1">{label}</span>
              {href === "/attention" && attention > 0 && (
                <span className="rounded-full bg-money-out px-2 py-0.5 text-[11px] font-bold text-white">{attention}</span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-t px-6 py-4">
        <p className="truncate text-[14px] font-semibold">{userName}</p>
        <p className="truncate text-[12px] text-ink-muted">{teamName}</p>
      </div>
    </aside>
  )
}
