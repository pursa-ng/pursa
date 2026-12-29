import { Activity, BookOpen, CalendarClock, House, Landmark, Bell, Network, Settings } from "lucide-react"

export type NavRole = "leader" | "subleader" | "member"

export const NAV = [
  { href: "/", label: "Home", icon: House, roles: ["leader", "subleader", "member"] },
  { href: "/books", label: "Books", icon: BookOpen, roles: ["leader", "subleader"] },
  { href: "/team", label: "Team", icon: Network, roles: ["leader", "subleader", "member"] },
  { href: "/attention", label: "Needs attention", icon: Bell, roles: ["leader", "subleader"] },
  { href: "/monthly", label: "Monthly items", icon: CalendarClock, roles: ["leader", "subleader"] },
  { href: "/activity", label: "Activity", icon: Activity, roles: ["leader", "subleader", "member"] },
  { href: "/bank", label: "Books vs bank", icon: Landmark, roles: ["leader", "subleader"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["leader", "subleader", "member"] },
] as const

export const navFor = (role: NavRole) => NAV.filter((n) => (n.roles as readonly string[]).includes(role))
export const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href))
