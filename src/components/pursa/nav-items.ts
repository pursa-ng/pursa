import { Activity, BookOpen, CalendarClock, House, Landmark, Bell, Network, Settings } from "lucide-react"

export const NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/books", label: "Books", icon: BookOpen },
  { href: "/team", label: "Team", icon: Network },
  { href: "/attention", label: "Needs attention", icon: Bell },
  { href: "/monthly", label: "Monthly items", icon: CalendarClock },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/bank", label: "Books vs bank", icon: Landmark },
  { href: "/settings", label: "Settings", icon: Settings },
]

export const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href))
