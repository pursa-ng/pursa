import Link from "next/link"
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Hourglass, ChevronRight, UserPlus, Users } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Money } from "@/components/pursa/money"
import { HoldingCard } from "@/components/pursa/holding-card"
import { MoneyActions } from "@/components/pursa/money-sheet"
import { MoneyChart } from "@/components/pursa/money-chart"
import { BookRow } from "@/components/pursa/book-row"
import { Empty, Panel } from "@/components/pursa/card"
import { MemberHome } from "@/components/pursa/member-home"
import { descendants, firstName, loadBooks, requireTeam } from "@/lib/data"
import { formatNairaServer } from "@/lib/format"
import { cn } from "@/lib/utils"

export default async function HomePage() {
  const ctx = await requireTeam()
  const { supabase, team, me, profile, isManager } = ctx
  if (!isManager) return <MemberHome ctx={ctx} />

  const rows = await loadBooks(supabase, team.id)
  const visible = rows.filter((r) => r.book)
  const members = rows.map((r) => r.member)

  const sixAgo = new Date(); sixAgo.setMonth(sixAgo.getMonth() - 5, 1); sixAgo.setHours(0, 0, 0, 0)
  const [{ data: pending }, { data: recentEntries }] = await Promise.all([
    supabase.from("entries").select("id, book_id, amount_kobo, note, created_at").eq("team_id", team.id).eq("status", "pending").order("created_at", { ascending: false }).limit(10),
    supabase.from("entries").select("id, book_id, direction, amount_kobo, note, status, created_at").eq("team_id", team.id).gte("created_at", sixAgo.toISOString()).order("created_at", { ascending: false }),
  ])
  const approved = (recentEntries ?? []).filter((e) => e.status === "approved")

  const holding = visible.reduce((s, r) => s + (r.book?.balance_kobo ?? 0), 0)
  const since30 = Date.now() - 30 * 86_400_000
  const in30 = approved.filter((e) => e.direction === "in" && +new Date(e.created_at) >= since30).reduce((s, e) => s + e.amount_kobo, 0)
  const out30 = approved.filter((e) => e.direction === "out" && +new Date(e.created_at) >= since30).reduce((s, e) => s + e.amount_kobo, 0)
  const nameByBook = new Map(visible.map((r) => [r.book!.book_id, r.member.display_name]))
  const balanceByMember = new Map(visible.map((r) => [r.member.id, r.book!.balance_kobo]))
  const overdrawn = visible.filter((r) => (r.book?.balance_kobo ?? 0) < 0)

  // Six-month chart
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sixAgo); d.setMonth(sixAgo.getMonth() + i)
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-NG", { month: "short" }), in: 0, out: 0 }
  })
  for (const e of approved) {
    const d = new Date(e.created_at)
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`)
    if (m) m[e.direction as "in" | "out"] += e.amount_kobo
  }

  // Holding by branch: each sub-leader directly under me, plus my direct members.
  const branches = members.filter((m) => m.role === "subleader" && m.parent_id === me.id).map((s) => {
    const team = [s, ...descendants(members, s.id)]
    return { id: s.id, name: s.display_name, people: team.length, total: team.reduce((t, m) => t + (balanceByMember.get(m.id) ?? 0), 0) }
  })
  const inBranches = new Set(branches.flatMap((b) => [b.id, ...descendants(members, b.id).map((d) => d.id)]))
  const direct = members.filter((m) => !inBranches.has(m.id))
  const branchRows = [
    { id: "direct", name: branches.length ? "Your direct members" : "Your members", people: direct.length, total: direct.reduce((t, m) => t + (balanceByMember.get(m.id) ?? 0), 0) },
    ...branches,
  ]

  const attention = [
    ...(pending ?? []).map((e) => ({ id: e.id, kind: "approval" as const, title: `${firstName(nameByBook.get(e.book_id))} asked for a payout`, detail: e.note || "Waiting for your approval", amount: -e.amount_kobo })),
    ...overdrawn.map((r) => ({ id: r.book!.book_id, kind: "overdrawn" as const, title: `${firstName(r.member.display_name)} is overdrawn`, detail: "Reminder goes on your chosen day", amount: r.book!.balance_kobo })),
  ]
  const recent = [...visible]
    .sort((a, b) => (b.book?.last_entry_at ?? b.member.created_at).localeCompare(a.book?.last_entry_at ?? a.member.created_at))
    .slice(0, 5)
  const options = visible.map((r) => ({ bookId: r.book!.book_id, name: r.member.display_name + (r.member.id === me.id ? " (you)" : "") }))
  const hasMembers = visible.length > 1

  return (
    <div className="space-y-5 lg:space-y-6">
      <div className="pt-1">
        <h1 className="font-heading text-[24px] leading-tight font-bold lg:text-[30px]">Hi, {firstName(profile?.full_name ?? me.display_name)}</h1>
        <p className="mt-0.5 text-[14px] text-ink-muted">Here&apos;s what you&apos;re holding for {team.name}.</p>
      </div>

      {/* Top: holding + money pair, KPIs on desktop */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="space-y-4">
          <HoldingCard kobo={holding} books={visible.length} line={in30 > 0 ? `${formatNairaServer(in30)} in this month` : ""} />
          <MoneyActions books={options} teamId={team.id} receiptShortcut />
        </div>
        <div className="hidden grid-cols-2 gap-4 lg:grid">
          <Kpi icon={<ArrowDownLeft className="size-[18px]" />} tone="in" label="Money in · 30 days" value={<Money kobo={in30} />} />
          <Kpi icon={<ArrowUpRight className="size-[18px]" />} tone="out" label="Money out · 30 days" value={<Money kobo={out30} />} />
          <Kpi icon={<Users className="size-[18px]" />} tone="brand" label="Books" value={visible.length} href="/books" />
          <Kpi icon={<AlertTriangle className="size-[18px]" />} tone={attention.length ? "out" : "brand"} label="Needs attention" value={attention.length} href="/attention" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="space-y-5 lg:space-y-6">
          {attention.length > 0 && (
            <Panel title="Needs attention" href="/attention" flush>
              <ul className="divide-y border-t">
                {attention.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <Link href="/attention" className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40">
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", a.kind === "overdrawn" ? "bg-money-out-tint text-money-out" : "bg-pending-tint text-pending")}>
                        {a.kind === "overdrawn" ? <AlertTriangle className="size-[18px]" /> : <Hourglass className="size-[18px]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold">{a.title}</p>
                        <p className="truncate text-[13px] text-ink-muted">{a.detail}</p>
                      </div>
                      <Money kobo={a.amount} tone={a.kind === "overdrawn" ? "out" : "plain"} className="text-[14px] font-semibold" />
                      <ChevronRight className="size-4 text-ink-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="Recent books" href={hasMembers ? "/books" : undefined} actionLabel="View all" flush className="lg:hidden">
            {hasMembers ? (
              <ul className="divide-y border-t">{recent.map((r) => <BookRow key={r.member.id} member={r.member} book={r.book} />)}</ul>
            ) : <AddFirst />}
          </Panel>

          <Panel title="Money in and out" action={<span className="text-[12px] text-ink-muted">Last 6 months</span>}>
            <MoneyChart months={months.map(({ label, in: i, out }) => ({ label, in: i, out }))} />
          </Panel>

          <Panel title="Recent activity" href="/activity" flush>
            {approved.length ? (
              <ul className="divide-y border-t">
                {(recentEntries ?? []).slice(0, 6).map((e) => (
                  <li key={e.id}>
                    <Link href={`/books/${e.book_id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.direction === "in" ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                        {e.direction === "in" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold">{nameByBook.get(e.book_id) ?? "Member"}</p>
                        <p className="truncate text-[12px] text-ink-muted">{new Date(e.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}{e.note ? ` · ${e.note}` : ""}</p>
                      </div>
                      <Money kobo={e.direction === "in" ? e.amount_kobo : -e.amount_kobo} signed tone={e.status === "approved" ? (e.direction === "in" ? "in" : "out") : "plain"} className="text-[14px] font-semibold" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="border-t px-5 py-6 text-center text-sm text-ink-muted">Your first Money in will show here.</p>}
          </Panel>
        </div>

        <div className="space-y-5 lg:space-y-6">
          <Panel title="Recent books" href={hasMembers ? "/books" : undefined} actionLabel="View all" flush className="hidden lg:block">
            {hasMembers ? (
              <ul className="divide-y border-t">{recent.map((r) => <BookRow key={r.member.id} member={r.member} book={r.book} />)}</ul>
            ) : <AddFirst />}
          </Panel>

          <Panel title="Holding by branch" href="/team" actionLabel="Team">
            <ul className="space-y-3">
              {branchRows.map((b) => {
                const pct = holding > 0 ? Math.max(0, Math.round((b.total / holding) * 100)) : 0
                return (
                  <li key={b.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={cn("truncate text-[14px] font-semibold", b.id !== "direct" && "text-subleader")}>{b.name}</p>
                      <Money kobo={b.total} tone={b.total < 0 ? "out" : "plain"} className="text-[14px] font-semibold" />
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div className={cn("h-full rounded-full", b.id === "direct" ? "bg-brand" : "bg-subleader")} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-20 text-right text-[12px] text-ink-muted">{b.people} {b.people === 1 ? "person" : "people"}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function Kpi({ icon, label, value, tone, href }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone: "in" | "out" | "brand"; href?: string }) {
  const body = (
    <div className="flex h-full flex-col justify-between rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgba(11,22,48,0.04)] transition-colors hover:border-border-strong">
      <span className={cn("grid size-9 place-items-center rounded-xl",
        tone === "in" && "bg-money-in-tint text-money-in", tone === "out" && "bg-money-out-tint text-money-out", tone === "brand" && "bg-brand/10 text-brand")}>{icon}</span>
      <div className="mt-4">
        <p className="font-heading text-[22px] leading-none font-bold">{value}</p>
        <p className="mt-1.5 text-[12px] text-ink-muted">{label}</p>
      </div>
    </div>
  )
  return href ? <Link href={href} className="block">{body}</Link> : body
}

function AddFirst() {
  return (
    <div className="border-t">
      <Empty icon={<UserPlus className="size-6" />} title="Add your first member" body="Each member gets a book that shows what you hold for them."
        action={<Link href="/team?add=1" className={buttonVariants({ className: "h-10 rounded-xl px-4" })}>Add member</Link>} />
    </div>
  )
}
