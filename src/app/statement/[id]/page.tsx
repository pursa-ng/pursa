import { notFound } from "next/navigation"
import { requireTeam } from "@/lib/data"
import { formatNairaServer as naira } from "@/lib/format"
import { PrintButton } from "./print-button"

export const metadata = { title: "Statement" }

export default async function StatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, team } = await requireTeam()
  const { data: book } = await supabase.from("book_balances").select("book_id, member_id, balance_kobo").eq("book_id", id).maybeSingle()
  if (!book) notFound()
  const [{ data: member }, { data: entries }] = await Promise.all([
    supabase.from("team_members").select("display_name, phone").eq("id", book.member_id).single(),
    supabase.from("entries").select("id, direction, amount_kobo, note, status, created_at").eq("book_id", id).eq("status", "approved").order("created_at"),
  ])
  let run = 0
  const rows = (entries ?? []).map((e) => { run += e.direction === "in" ? e.amount_kobo : -e.amount_kobo; return { ...e, after: run } })
  const tin = rows.filter((r) => r.direction === "in").reduce((s, r) => s + r.amount_kobo, 0)
  const tout = rows.filter((r) => r.direction === "out").reduce((s, r) => s + r.amount_kobo, 0)
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })

  return (
    <div className="min-h-dvh bg-surface-muted py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl justify-end px-4 print:hidden"><PrintButton /></div>
      <article className="mx-auto max-w-3xl bg-white p-8 text-[#0b1630] shadow-sm sm:p-12 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between border-b-4 border-[#033473] pb-6">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/pursa-lockup.svg" alt="Pursa" className="h-8" />
            <p className="mt-3 text-[13px] text-[#5a6478]">{team.name}</p>
          </div>
          <div className="text-right">
            <p className="font-heading text-[22px] font-bold">Statement</p>
            <p className="text-[13px] text-[#5a6478]">Issued {fmt(new Date().toISOString())}</p>
          </div>
        </header>
        <section className="grid grid-cols-2 gap-6 py-6 text-[14px]">
          <div>
            <p className="text-[12px] text-[#5a6478]">Member</p>
            <p className="font-semibold">{member?.display_name}</p>
            {member?.phone && <p className="text-[#5a6478]">+{member.phone}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3 text-right">
            <div><p className="text-[12px] text-[#5a6478]">Money in</p><p className="font-semibold text-[#0E7A43]">{naira(tin)}</p></div>
            <div><p className="text-[12px] text-[#5a6478]">Money out</p><p className="font-semibold text-[#C0382A]">{naira(tout)}</p></div>
            <div><p className="text-[12px] text-[#5a6478]">Balance</p><p className="font-bold">{naira(book.balance_kobo)}</p></div>
          </div>
        </section>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-y border-[#c9d3e3] text-left text-[12px] text-[#5a6478]">
              <th className="py-2 font-semibold">Date</th><th className="py-2 font-semibold">Details</th>
              <th className="py-2 text-right font-semibold">In</th><th className="py-2 text-right font-semibold">Out</th><th className="py-2 text-right font-semibold">Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-[#5a6478]">No entries yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-[#e3e8f0] tabular">
                <td className="py-2 whitespace-nowrap">{fmt(r.created_at)}</td>
                <td className="py-2">{r.note || (r.direction === "in" ? "Money in" : "Money out")}</td>
                <td className="py-2 text-right text-[#0E7A43]">{r.direction === "in" ? naira(r.amount_kobo) : ""}</td>
                <td className="py-2 text-right text-[#C0382A]">{r.direction === "out" ? naira(r.amount_kobo) : ""}</td>
                <td className="py-2 text-right font-medium">{naira(r.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <footer className="mt-10 border-t border-[#e3e8f0] pt-4 text-[11px] text-[#5a6478]">
          This statement shows money recorded by your team leader in Pursa. Pursa keeps the record; it does not hold money.
        </footer>
      </article>
    </div>
  )
}
