import { PageHeader } from "@/components/pursa/card"
import Link from "next/link"
import { Money } from "@/components/pursa/money"
import { loadBooks, requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"

export const metadata = { title: "Activity" }

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "all" } = await searchParams
  const { supabase, team } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const name = new Map(rows.map((r) => [r.book!.book_id, r.member.display_name]))

  let q = supabase.from("entries").select("id, book_id, direction, amount_kobo, note, status, created_at")
    .eq("team_id", team.id).order("created_at", { ascending: false }).limit(200)
  if (f === "in") q = q.eq("direction", "in").eq("status", "approved")
  if (f === "out") q = q.eq("direction", "out").eq("status", "approved")
  if (f === "pending") q = q.eq("status", "pending")
  const { data: entries } = await q

  const filters = [["all", "All"], ["in", "Money in"], ["out", "Money out"], ["pending", "Waiting"]]

  return (
    <div className="space-y-4 mx-auto max-w-3xl">
      <PageHeader title="Activity" subtitle="Every Money in and Money out in your team, newest first." />
      <div className="flex gap-2 overflow-x-auto">
        {filters.map(([k, label]) => (
          <Link key={k} href={k === "all" ? "/activity" : `/activity?f=${k}`}
            className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold whitespace-nowrap", f === k ? "border-brand bg-brand text-white" : "bg-card text-ink-muted")}>
            {label}
          </Link>
        ))}
      </div>
      {!(entries ?? []).length ? (
        <p className="rounded-2xl border bg-card p-5 text-center text-sm text-ink-muted">Nothing here yet.</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {(entries ?? []).map((e) => (
            <li key={e.id}>
              <Link href={`/books/${e.book_id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-lg font-bold",
                  e.direction === "in" ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                  {e.direction === "in" ? "+" : "−"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{name.get(e.book_id) ?? "Member"}</p>
                  <p className="truncate text-[13px] text-ink-muted">
                    {new Date(e.created_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                    {e.note ? ` · ${e.note}` : ""}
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
      )}
    </div>
  )
}
