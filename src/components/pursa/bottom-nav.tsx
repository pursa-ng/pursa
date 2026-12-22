"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpen, House, Network, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

const items = [
  { href: "/", label: "Home", icon: House },
  { href: "/books", label: "Books", icon: BookOpen },
  { href: "/team", label: "Team", icon: Network },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function BottomNav() {
  const path = usePathname()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface/95 backdrop-blur pb-safe">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-medium",
                  active ? "text-brand" : "text-ink-muted"
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
