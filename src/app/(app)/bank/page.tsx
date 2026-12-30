import { CheckCircle2, Landmark, Scale, Wallet } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { BankArt } from "@/components/pursa/illustrations"
import { PageHeader, Panel, RichEmpty, Stat } from "@/components/pursa/card"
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
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Books vs bank" subtitle="Check that the money in your bank matches what your books say you hold." />

      {!last ? (
        <RichEmpty art={<BankArt />} title="Know your books and your bank agree"
          body="Pursa never touches your bank account. Once in a while, type in what your bank app shows and Pursa compares it with what your books say you hold, so a missed entry never goes unnoticed."
          steps={[
            { title: "Open your bank app", body: "Look at the account you keep team money in." },
            { title: "Enter the balance", body: "Pursa compares it with your books total." },
            { title: "Fix any gap", body: "A difference usually means an entry wasn't recorded." },
          ]}>
          {isManager && <div className="border-t p-5 sm:p-6"><BankCheck teamId={team.id} booksTotal={booksTotal} /></div>}
        </RichEmpty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={<Wallet className="size-5" />} label="Your books say you hold" value={<Money kobo={booksTotal} />} />
            <Stat icon={<Landmark className="size-5" />} label={`Bank on ${fmt(last.created_at)}`} value={<Money kobo={last.bank_balance_kobo} />} />
            <Stat icon={diff === 0 ? <CheckCircle2 className="size-5" /> : <Scale className="size-5" />} tone={diff === 0 ? "in" : "out"}
              label={diff === 0 ? "Matched" : diff! > 0 ? "Bank has more" : "Bank is short"} value={diff === 0 ? "₦0" : <Money kobo={Math.abs(diff!)} />} />
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            {isManager && <Panel title="Check again"><BankCheck teamId={team.id} booksTotal={booksTotal} /></Panel>}
            <Panel title="Past checks" flush>
              <ul className="divide-y border-t">
                {(checks ?? []).map((c) => {
                  const d = c.bank_balance_kobo - c.books_total_kobo
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-5 py-3.5">
                      <span className={cn("grid size-9 place-items-center rounded-xl", d === 0 ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                        {d === 0 ? <CheckCircle2 className="size-4" /> : <Scale className="size-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold">{fmt(c.created_at)}</p>
                        <p className="truncate text-[12px] text-ink-muted">Bank <Money kobo={c.bank_balance_kobo} /> · Books <Money kobo={c.books_total_kobo} />{c.note ? ` · ${c.note}` : ""}</p>
                      </div>
                      <span className={cn("text-[13px] font-semibold", d === 0 ? "text-money-in" : "text-money-out")}>{d === 0 ? "Matched" : <Money kobo={d} signed />}</span>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
