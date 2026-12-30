import Link from "next/link"
import { Suspense } from "react"
import { ChevronRight } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { PageHeader, RichEmpty } from "@/components/pursa/card"
import { TeamArt } from "@/components/pursa/illustrations"
import { initials } from "@/lib/initials"
import { loadBooks, requireTeam, type Book, type Member } from "@/lib/data"
import { cn } from "@/lib/utils"
import { AddMember } from "./add-member"

export const metadata = { title: "Team" }

export default async function TeamPage() {
  const { supabase, team, me, isManager } = await requireTeam()
  const rows = await loadBooks(supabase, team.id)
  const members = rows.map((r) => r.member)
  const bookOf = new Map(rows.map((r) => [r.member.id, r.book]))
  const leader = members.find((m) => m.role === "leader")
  const ids = new Set(members.map((m) => m.id))
  const kids = (id: string) => members.filter((m) => m.role !== "leader" && (m.parent_id && ids.has(m.parent_id) ? m.parent_id : leader?.id) === id)

  function Node({ m, depth }: { m: Member; depth: number }) {
    const children = kids(m.id)
    const sub = m.role === "subleader"
    const book = bookOf.get(m.id) as Book | null | undefined
    const inner = (
      <>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-[13px] font-bold",
          sub ? "bg-subleader-tint text-subleader" : m.role === "leader" ? "bg-navy text-white" : "bg-surface-muted text-navy dark:text-sky")}>
          {initials(m.display_name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-[15px] font-semibold", sub && "text-subleader")}>{m.display_name}{m.id === me.id && <span className="font-normal text-ink-muted"> (you)</span>}</p>
          <p className="truncate text-[12px] text-ink-muted">
            {m.role === "leader" ? "Leader" : sub ? `Sub-leader · ${children.length} under` : "Member"}
            {!m.user_id && m.role !== "leader" ? " · not on Pursa yet" : ""}
          </p>
        </div>
        {book && <Money kobo={book.balance_kobo} tone={book.balance_kobo < 0 ? "out" : "plain"} className="text-[14px] font-semibold" />}
        {book && <ChevronRight className="size-4 text-ink-muted" />}
      </>
    )
    return (
      <li>
        {book ? (
          <Link href={`/books/${book.book_id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/50">{inner}</Link>
        ) : <div className="flex items-center gap-3 px-3 py-2.5">{inner}</div>}
        {children.length > 0 && (
          <ul className={cn("ml-8 border-l-2 pl-2", depth === 0 ? "border-border" : "border-subleader/30")}>
            {children.map((c) => <Node key={c.id} m={c} depth={depth + 1} />)}
          </ul>
        )}
      </li>
    )
  }

  const parents = members.filter((m) => m.role !== "member").map((m) => ({ id: m.id, name: m.display_name, role: m.role }))
  const root = me.role === "subleader" ? members.find((m) => m.id === me.id) : leader
  const subs = members.filter((m) => m.role === "subleader").length
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Team" subtitle={`${members.length} ${members.length === 1 ? "person" : "people"}${subs ? ` · ${subs} sub-leader${subs === 1 ? "" : "s"}` : ""}`}
        action={isManager ? <Suspense><AddMember teamId={team.id} parents={parents} defaultParent={me.id} /></Suspense> : undefined} />
      <ul className="rounded-2xl border bg-card p-2 shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
        {root && <Node m={root} depth={0} />}
      </ul>
      {members.length <= 1 && isManager && (
        <div className="mt-5">
          <RichEmpty art={<TeamArt />} title="Build your team tree"
            body="Add the people you hold money for. Make your strongest people sub-leaders and they can run their own branch: they record money and approve payouts for their people only."
            steps={[
              { title: "Add members", body: "Each one gets a book right away." },
              { title: "Choose sub-leaders", body: "They manage only the people under them." },
              { title: "Invite on WhatsApp", body: "Members sign in with their phone to see their book." },
            ]} />
        </div>
      )}
    </div>
  )
}
