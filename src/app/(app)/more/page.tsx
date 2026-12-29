import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { navFor } from "@/components/pursa/nav-items"
import { requireTeam } from "@/lib/data"

export const metadata = { title: "More" }

export default async function MorePage() {
  const { me } = await requireTeam()
  return (
    <div className="space-y-4">
      <h1 className="text-[24px] font-bold">More</h1>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {navFor(me.role).slice(3).map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-muted/50">
              <Icon className="size-5 text-brand" />
              <span className="flex-1 text-[15px] font-semibold">{label}</span>
              <ChevronRight className="size-4 text-ink-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
