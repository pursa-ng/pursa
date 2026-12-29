import { PageHeader } from "@/components/pursa/card"
import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { loadBooks, requireTeam } from "@/lib/data"
import { Decide } from "./decide"

export const metadata = { title: "Needs attention" }

export default async function AttentionPage() {
  const { supabase, team, isManager } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const name = new Map(rows.map((r) => [r.book!.book_id, r.member.display_name]))
  const { data: pending } = await supabase
    .from("entries").select("id, book_id, amount_kobo, note, created_at")
    .eq("team_id", team.id).eq("status", "pending").order("created_at", { ascending: false })
  const overdrawn = rows.filter((r) => r.book!.balance_kobo < 0)
  const nothing = !(pending ?? []).length && !overdrawn.length

  return (
    <div className="space-y-6">
      <PageHeader title="Needs attention" subtitle="Payout requests waiting for you, and books that are overdrawn." />
      {nothing && <p className="rounded-2xl border bg-card p-5 text-center text-sm text-ink-muted">All clear. Nothing needs you right now.</p>}

      {(pending ?? []).length > 0 && (
        <section>
          <h2 className="mb-2.5 text-[17px] font-bold">Payout requests</h2>
          <ul className="space-y-3">
            {(pending ?? []).map((e) => (
              <li key={e.id} className="rounded-2xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{name.get(e.book_id) ?? "Member"}</p>
                    <p className="text-[13px] text-ink-muted">
                      {new Date(e.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                      {e.note ? ` · ${e.note}` : ""}
                    </p>
                  </div>
                  <Money kobo={e.amount_kobo} className="text-[17px] font-bold" />
                </div>
                {isManager && <Decide entryId={e.id} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {overdrawn.length > 0 && (
        <section>
          <h2 className="mb-2.5 text-[17px] font-bold">Overdrawn books</h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {overdrawn.map((r) => (
              <li key={r.member.id}>
                <Link href={`/books/${r.book!.book_id}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid size-10 place-items-center rounded-full bg-money-out-tint text-money-out"><AlertTriangle className="size-[18px]" /></span>
                  <p className="flex-1 font-semibold">{r.member.display_name}</p>
                  <Money kobo={r.book!.balance_kobo} tone="out" className="font-semibold" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
