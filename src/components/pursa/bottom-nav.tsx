"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Activity, BookOpen, House, Menu, Network, Settings } from "lucide-react"
import { navFor, isActive, type NavRole } from "@/components/pursa/nav-items"
import { cn } from "@/lib/utils"

export function BottomNav({ attention, role }: { attention: number; role: NavRole }) {
  const path = usePathname()
  const items = role === "member"
    ? [{ href: "/", label: "Home", icon: House }, { href: "/activity", label: "Activity", icon: Activity }, { href: "/team", label: "Team", icon: Network }, { href: "/settings", label: "Settings", icon: Settings }]
    : [{ href: "/", label: "Home", icon: House }, { href: "/books", label: "Books", icon: BookOpen }, { href: "/team", label: "Team", icon: Network }, { href: "/more", label: "More", icon: Menu }]
  const moreRoutes = navFor(role).slice(3).map((n) => n.href as string).concat("/more")
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-md pb-safe lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/more" ? moreRoutes.some((r) => path.startsWith(r)) : isActive(path, href)
          return (
            <li key={href}>
              <Link href={href} className={cn("relative flex flex-col items-center gap-1 pt-2.5 pb-1.5 text-[11px] font-semibold", active ? "text-brand" : "text-ink-muted")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-brand/10")}>
                  <Icon className="size-[20px]" strokeWidth={active ? 2.4 : 1.9} />
                </span>
                {label}
                {href === "/more" && attention > 0 && <span className="absolute top-2 left-1/2 ml-3 size-2 rounded-full bg-money-out ring-2 ring-card" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
