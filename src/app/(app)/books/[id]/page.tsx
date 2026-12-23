import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Money } from "@/components/pursa/money"
import { MoneyActions } from "@/components/pursa/money-sheet"
import { PayoutRequest } from "./payout-request"
import { requireTeam, type Entry } from "@/lib/data"
import { cn } from "@/lib/utils"

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, isManager, me } = await requireTeam()

  const { data: book } = await supabase.from("book_balances").select("book_id, member_id, balance_kobo, pending_kobo").eq("book_id", id).maybeSingle()
  if (!book) notFound()
  const [{ data: member }, { data: entries }] = await Promise.all([
    supabase.from("team_members").select("id, display_name, role, phone").eq("id", book.member_id).single(),
    supabase.from("entries").select("id, book_id, direction, amount_kobo, note, status, created_at").eq("book_id", id).order("created_at", { ascending: true }),
  ])
  if (!member) notFound()

  // Running balance, oldest first, then show newest first.
  let running = 0
  const history = ((entries ?? []) as Entry[]).map((e) => {
    if (e.status === "approved") running += e.direction === "in" ? e.amount_kobo : -e.amount_kobo
    return { ...e, after: running }
  }).reverse()

  const months = new Map<string, typeof history>()
  for (const e of history) {
    const k = new Date(e.created_at).toLocaleDateString("en-NG", { month: "long", year: "numeric" })
    months.set(k, [...(months.get(k) ?? []), e])
  }
  const isOwn = member.id === me.id

  return (
    <div className="space-y-6">
      <Link href="/books" className="-ml-1 inline-flex items-center gap-1 text-sm font-semibold text-brand">
        <ArrowLeft className="size-4" /> Books
      </Link>

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <h1 className={cn("text-[22px] font-bold", member.role === "subleader" && "text-subleader")}>{member.display_name}</h1>
          {member.role === "subleader" && <Badge className="bg-subleader-tint text-subleader">Sub-leader</Badge>}
        </div>
        <p className="mt-1 text-sm text-ink-muted">You hold for {isOwn ? "yourself" : member.display_name.split(" ")[0]}</p>
        <p className={cn("mt-3 font-heading text-[32px] leading-none font-bold", book.balance_kobo < 0 && "text-money-out")}>
          <Money kobo={book.balance_kobo} />
        </p>
        {book.balance_kobo < 0 && <p className="mt-2 text-sm font-medium text-money-out">Overdrawn</p>}
        {book.pending_kobo > 0 && (
          <p className="mt-2 text-sm text-pending">
            <Money kobo={book.pending_kobo} /> waiting for approval
          </p>
        )}
      </section>

      {isManager ? (
        <MoneyActions books={[{ bookId: book.book_id, name: member.display_name }]} fixedBookId={book.book_id} />
      ) : isOwn ? (
        <PayoutRequest bookId={book.book_id} />
      ) : null}

      <section>
        <h2 className="mb-2.5 text-[17px] font-bold">History</h2>
        {history.length === 0 ? (
          <p className="rounded-xl border bg-card p-5 text-center text-sm text-ink-muted">No entries yet. Record Money in to start this book.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card">
            {[...months.entries()].map(([month, list]) => (
              <div key={month}>
                <p className="bg-surface-muted px-4 py-2 text-[12px] font-semibold text-ink-muted">{month}</p>
                <ul className="divide-y">
                  {list.map((e) => (
                    <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold">{e.direction === "in" ? "Money in" : "Money out"}</p>
                        <p className="truncate text-[13px] text-ink-muted">
                          {new Date(e.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                          {e.note ? ` · ${e.note}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <Money kobo={e.direction === "in" ? e.amount_kobo : -e.amount_kobo} signed tone={e.status !== "approved" ? "plain" : e.direction === "in" ? "in" : "out"}
                          className={cn("text-[15px] font-semibold", e.status === "rejected" && "line-through opacity-60")} />
                        <p className="text-[12px] text-ink-muted">
                          {e.status === "pending" ? <span className="text-pending">Waiting</span> : e.status === "rejected" ? "Declined" : <>Balance <Money kobo={e.after} /></>}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
