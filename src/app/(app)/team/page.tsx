import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { initials, loadBooks, requireTeam, type Member } from "@/lib/data"
import { cn } from "@/lib/utils"
import { AddMember } from "./add-member"

export const metadata = { title: "Team" }

export default async function TeamPage() {
  const { supabase, team, isManager } = await requireTeam()
  const rows = await loadBooks(supabase, team.id)
  const members = rows.map((r) => r.member)
  const leader = members.find((m) => m.role === "leader")
  const kids = (id: string | null) => members.filter((m) => m.role !== "leader" && (m.parent_id ?? leader?.id ?? null) === id)

  function Node({ m, depth }: { m: Member; depth: number }) {
    const children = kids(m.id)
    const sub = m.role === "subleader"
    return (
      <li>
        <div className="flex items-center gap-3 py-2.5" style={{ paddingLeft: depth * 20 }}>
          {depth > 0 && <span className="h-px w-3 bg-border-strong" />}
          <Avatar className="size-9">
            <AvatarFallback className={cn("text-[12px] font-semibold", sub ? "bg-subleader-tint text-subleader" : m.role === "leader" ? "bg-navy text-white" : "bg-surface-muted text-navy dark:text-sky")}>
              {initials(m.display_name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className={cn("truncate text-[15px] font-semibold", sub && "text-subleader")}>{m.display_name}</p>
            <p className="text-[12px] text-ink-muted">
              {m.role === "leader" ? "Leader" : sub ? `Sub-leader · ${children.length} under` : "Member"}
              {m.user_id ? "" : " · not on Pursa yet"}
            </p>
          </div>
        </div>
        {children.length > 0 && (
          <ul className="border-l border-border-strong" style={{ marginLeft: depth * 20 + 18 }}>
            {children.map((c) => <Node key={c.id} m={c} depth={1} />)}
          </ul>
        )}
      </li>
    )
  }

  const parents = members.filter((m) => m.role !== "member").map((m) => ({ id: m.id, name: m.display_name, role: m.role }))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-bold">Team</h1>
        <span className="text-sm text-ink-muted">{members.length} {members.length === 1 ? "person" : "people"}</span>
      </div>
      {isManager && <AddMember teamId={team.id} parents={parents} />}
      <ul className="rounded-xl border bg-card px-4 py-2">
        {leader && <Node m={leader} depth={0} />}
      </ul>
    </div>
  )
}
