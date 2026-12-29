import { PageHeader } from "@/components/pursa/card"
import { Money } from "@/components/pursa/money"
import { loadBooks, requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"
import { BankCheck } from "./bank-check"

export const metadata = { title: "Books vs bank" }

export default async function BankPage() {
  const { supabase, team, isManager } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const booksTotal = rows.reduce((s, r) => s + (r.book?.balance_kobo ?? 0), 0)
  const { data: checks } = await supabase.from("bank_checks").select("id, bank_balance_kobo, books_total_kobo, note, created_at")
    .eq("team_id", team.id).order("created_at", { ascending: false }).limit(20)
  const last = checks?.[0]
  const diff = last ? last.bank_balance_kobo - last.books_total_kobo : null

  return (
    <div className="space-y-6 mx-auto max-w-3xl">
      <div>
        <PageHeader title="Books vs bank" subtitle="Check that the money in your bank matches what your books say you hold." />
        <p className="text-sm text-ink-muted">Check that the money in your bank matches what your books say you hold.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm text-ink-muted">Your books say you hold</p>
          <p className="mt-1 font-heading text-[26px] font-bold"><Money kobo={booksTotal} /></p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm text-ink-muted">Last bank check</p>
          {last ? (
            <>
              <p className="mt-1 font-heading text-[26px] font-bold"><Money kobo={last.bank_balance_kobo} /></p>
              <p className={cn("text-sm font-medium", diff === 0 ? "text-money-in" : "text-money-out")}>
                {diff === 0 ? "Matched" : <>{diff! > 0 ? "Bank has " : "Bank is short by "}<Money kobo={Math.abs(diff!)} />{diff! > 0 ? " more" : ""}</>}
              </p>
            </>
          ) : <p className="mt-1 text-sm text-ink-muted">No check yet.</p>}
        </div>
      </div>

      {isManager && <BankCheck teamId={team.id} booksTotal={booksTotal} />}

      {(checks ?? []).length > 0 && (
        <section>
          <h2 className="mb-2.5 text-[17px] font-bold">Past checks</h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {(checks ?? []).map((c) => {
              const d = c.bank_balance_kobo - c.books_total_kobo
              return (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{new Date(c.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p>
                    <p className="truncate text-[13px] text-ink-muted">Bank <Money kobo={c.bank_balance_kobo} /> · Books <Money kobo={c.books_total_kobo} />{c.note ? ` · ${c.note}` : ""}</p>
                  </div>
                  <span className={cn("text-sm font-semibold", d === 0 ? "text-money-in" : "text-money-out")}>
                    {d === 0 ? "Matched" : <Money kobo={d} signed />}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
