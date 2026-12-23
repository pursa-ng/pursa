"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpen, House, Menu, Network } from "lucide-react"
import { NAV, isActive } from "@/components/pursa/nav-items"
import { cn } from "@/lib/utils"

const items = [
  { href: "/", label: "Home", icon: House },
  { href: "/books", label: "Books", icon: BookOpen },
  { href: "/team", label: "Team", icon: Network },
  { href: "/more", label: "More", icon: Menu },
]
const moreRoutes = NAV.slice(3).map((n) => n.href).concat("/more")

export function BottomNav({ attention }: { attention: number }) {
  const path = usePathname()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface/95 backdrop-blur pb-safe lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/more" ? moreRoutes.some((r) => path.startsWith(r)) : isActive(path, href)
          return (
            <li key={href}>
              <Link href={href} className={cn("relative flex flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-medium", active ? "text-brand" : "text-ink-muted")}>
                <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                {label}
                {href === "/more" && attention > 0 && <span className="absolute top-2 left-1/2 ml-2 size-2 rounded-full bg-money-out" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
