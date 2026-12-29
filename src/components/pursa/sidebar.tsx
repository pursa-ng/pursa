"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Lockup } from "@/components/pursa/logo"
import { navFor, isActive, type NavRole } from "@/components/pursa/nav-items"
import { UserMenu } from "@/components/pursa/user-menu"
import { cn } from "@/lib/utils"

const roleLabel = { leader: "Leader", subleader: "Sub-leader", member: "Member" }

export function Sidebar({ teamName, userName, role, attention }: { teamName: string; userName: string; role: NavRole; attention: number }) {
  const path = usePathname()
  return (
    <aside className="fold fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-navy text-white lg:flex">
      <div className="relative z-10 px-6 pt-7 pb-6">
        <Lockup onDark className="h-7" />
      </div>
      <div className="relative z-10 mx-4 mb-5 rounded-2xl bg-white/[0.07] px-4 py-3.5 ring-1 ring-white/10">
        <p className="truncate font-heading text-[15px] font-bold">{teamName}</p>
        <p className="mt-0.5 text-[12px] text-sky">{roleLabel[role]}</p>
      </div>
      <nav className="relative z-10 flex-1 space-y-0.5 overflow-y-auto px-3">
        {navFor(role).map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href)
          return (
            <Link key={href} href={href}
              className={cn("group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors",
                active ? "bg-white text-navy shadow-sm" : "text-white/75 hover:bg-white/[0.08] hover:text-white")}>
              <Icon className={cn("size-[18px]", active ? "text-brand" : "text-white/60 group-hover:text-white")} strokeWidth={active ? 2.4 : 2} />
              <span className="flex-1">{label}</span>
              {href === "/attention" && attention > 0 && (
                <span className={cn("min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold", active ? "bg-money-out text-white" : "bg-sunflower text-navy")}>{attention}</span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="relative z-10 p-3">
        <UserMenu name={userName} dark />
      </div>
    </aside>
  )
}
