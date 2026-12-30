import Link from "next/link"
import { ArrowDownLeft, ArrowUpRight, Hourglass } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { ActivityArt } from "@/components/pursa/illustrations"
import { PageHeader, RichEmpty, Stat } from "@/components/pursa/card"
import { loadBooks, requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"

export const metadata = { title: "Activity" }

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "all" } = await searchParams
  const { supabase, team } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const name = new Map(rows.map((r) => [r.book!.book_id, r.member.display_name]))

  const { data: all } = await supabase.from("entries").select("id, book_id, direction, amount_kobo, note, status, created_at")
    .eq("team_id", team.id).order("created_at", { ascending: false }).limit(300)
  const entries = (all ?? []).filter((e) =>
    f === "in" ? e.direction === "in" && e.status === "approved" : f === "out" ? e.direction === "out" && e.status === "approved" : f === "pending" ? e.status === "pending" : true)

  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
  const thisMonth = (all ?? []).filter((e) => e.status === "approved" && new Date(e.created_at) >= monthStart)
  const mIn = thisMonth.filter((e) => e.direction === "in").reduce((s, e) => s + e.amount_kobo, 0)
  const mOut = thisMonth.filter((e) => e.direction === "out").reduce((s, e) => s + e.amount_kobo, 0)
  const waiting = (all ?? []).filter((e) => e.status === "pending").length

  const days = new Map<string, typeof entries>()
  const today = new Date().toDateString(), yest = new Date(Date.now() - 86_400_000).toDateString()
  for (const e of entries) {
    const d = new Date(e.created_at)
    const k = d.toDateString() === today ? "Today" : d.toDateString() === yest ? "Yesterday" : d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })
    days.set(k, [...(days.get(k) ?? []), e])
  }
  const filters = [["all", "All"], ["in", "Money in"], ["out", "Money out"], ["pending", "Waiting"]] as const
  const month = new Date().toLocaleDateString("en-NG", { month: "long" })

  if (!(all ?? []).length) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Activity" subtitle="Every Money in and Money out in your team, newest first." />
        <RichEmpty art={<ActivityArt />} title="Your team's money trail starts here"
          body="Each time money comes in or goes out, it's recorded here with who, how much and when. Entries can't be edited or deleted, so this is a record everyone can trust."
          steps={[
            { title: "Record Money in", body: "When you receive money for a member." },
            { title: "Record Money out", body: "When you pay a member or spend on their behalf." },
            { title: "Everyone sees the same record", body: "Members see their own entries on their book." },
          ]}
          action={<Link href="/" className="inline-flex h-12 items-center rounded-xl bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand/90">Go to Home to record money</Link>} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Activity" subtitle="Every Money in and Money out in your team, newest first." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<ArrowDownLeft className="size-5" />} tone="in" label={`Money in · ${month}`} value={<Money kobo={mIn} />} />
        <Stat icon={<ArrowUpRight className="size-5" />} tone="out" label={`Money out · ${month}`} value={<Money kobo={mOut} />} />
        <Stat icon={<Hourglass className="size-5" />} tone="pending" label="Waiting for approval" value={waiting} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map(([k, label]) => (
          <Link key={k} href={k === "all" ? "/activity" : `/activity?f=${k}`}
            className={cn("rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              f === k ? "border-brand bg-brand text-white" : "bg-card text-ink-muted hover:text-ink")}>{label}</Link>
        ))}
      </div>
      {entries.length === 0 ? (
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-ink-muted">Nothing matches this filter yet.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
          {[...days.entries()].map(([day, list]) => (
            <div key={day}>
              <p className="bg-surface-muted/60 px-5 py-2 text-[12px] font-semibold text-ink-muted">{day}</p>
              <ul className="divide-y">
                {list.map((e) => (
                  <li key={e.id}>
                    <Link href={`/books/${e.book_id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40">
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", e.direction === "in" ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                        {e.direction === "in" ? <ArrowDownLeft className="size-[18px]" /> : <ArrowUpRight className="size-[18px]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold">{name.get(e.book_id) ?? "Member"}</p>
                        <p className="truncate text-[13px] text-ink-muted">
                          {new Date(e.created_at).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}
                          {e.note ? ` · ${e.note}` : ` · ${e.direction === "in" ? "Money in" : "Money out"}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <Money kobo={e.direction === "in" ? e.amount_kobo : -e.amount_kobo} signed
                          tone={e.status === "approved" ? (e.direction === "in" ? "in" : "out") : "plain"}
                          className={cn("text-[15px] font-semibold", e.status === "rejected" && "line-through opacity-60")} />
                        {e.status !== "approved" && <p className={cn("text-[12px]", e.status === "pending" ? "text-pending" : "text-ink-muted")}>{e.status === "pending" ? "Waiting" : "Declined"}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
