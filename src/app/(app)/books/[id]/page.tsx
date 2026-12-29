import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Paperclip } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { MoneyActions } from "@/components/pursa/money-sheet"
import { Panel } from "@/components/pursa/card"
import { PayoutRequest } from "./payout-request"
import { MemberActions } from "./member-actions"
import { initials } from "@/lib/initials"
import { loadBooks, requireTeam, type Entry } from "@/lib/data"
import { cn } from "@/lib/utils"

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, isManager, me, team } = await requireTeam()

  const { data: book } = await supabase.from("book_balances").select("book_id, member_id, balance_kobo, pending_kobo").eq("book_id", id).maybeSingle()
  if (!book) notFound()
  const [{ data: member }, { data: entries }, rows] = await Promise.all([
    supabase.from("team_members").select("id, display_name, role, phone, parent_id, user_id").eq("id", book.member_id).single(),
    supabase.from("entries").select("id, book_id, direction, amount_kobo, note, status, created_at, receipt_path").eq("book_id", id).order("created_at", { ascending: true }),
    loadBooks(supabase, team.id),
  ])
  if (!member) notFound()

  const paths = (entries ?? []).map((e) => e.receipt_path).filter(Boolean) as string[]
  const signed = paths.length ? (await supabase.storage.from("receipts").createSignedUrls(paths, 3600)).data ?? [] : []
  const urlFor = new Map<string, string>(signed.filter((s) => s.signedUrl && s.path).map((s) => [s.path as string, s.signedUrl as string]))

  let running = 0
  const history = ((entries ?? []) as (Entry & { receipt_path: string | null })[]).map((e) => {
    if (e.status === "approved") running += e.direction === "in" ? e.amount_kobo : -e.amount_kobo
    return { ...e, after: running }
  }).reverse()
  const months = new Map<string, typeof history>()
  for (const e of history) {
    const k = new Date(e.created_at).toLocaleDateString("en-NG", { month: "long", year: "numeric" })
    months.set(k, [...(months.get(k) ?? []), e])
  }
  const totalIn = history.filter((e) => e.status === "approved" && e.direction === "in").reduce((s, e) => s + e.amount_kobo, 0)
  const totalOut = history.filter((e) => e.status === "approved" && e.direction === "out").reduce((s, e) => s + e.amount_kobo, 0)
  const isOwn = member.id === me.id
  const sub = member.role === "subleader"
  const parents = rows.map((r) => r.member).filter((m) => m.role !== "member" && m.id !== member.id).map((m) => ({ value: m.id, label: m.display_name }))
  const canManage = isManager && member.role !== "leader"

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {isManager && (
        <Link href="/books" className="-ml-1 inline-flex items-center gap-1 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" /> Books
        </Link>
      )}

      <section className="rounded-3xl border bg-card p-5 shadow-[0_1px_2px_rgba(11,22,48,0.04)] sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <span className={cn("grid size-14 shrink-0 place-items-center rounded-2xl text-[18px] font-bold", sub ? "bg-subleader-tint text-subleader" : "bg-surface-muted text-navy dark:text-sky")}>
            {initials(member.display_name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className={cn("font-heading text-[22px] font-bold", sub && "text-subleader")}>{member.display_name}</h1>
              {sub && <span className="rounded-full bg-subleader-tint px-2.5 py-0.5 text-[12px] font-semibold text-subleader">Sub-leader</span>}
              {member.role === "leader" && <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[12px] font-semibold text-brand">Leader</span>}
              {!member.user_id && member.role !== "leader" && <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[12px] font-medium text-ink-muted">Not on Pursa yet</span>}
            </div>
            <p className="mt-0.5 text-sm text-ink-muted">{member.phone ? `+${member.phone}` : "No phone number"}</p>
          </div>
          <MemberActions
            member={{ id: member.id, name: member.display_name, phone: member.phone, role: member.role, parentId: member.parent_id, onPursa: !!member.user_id }}
            bookId={book.book_id} parents={parents} canManage={canManage} balance={book.balance_kobo} teamName={team.name}
          />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-[13px] text-ink-muted">{isOwn ? "Your balance" : "Balance held"}</p>
            <p className={cn("mt-1 font-heading text-[30px] leading-none font-bold", book.balance_kobo < 0 && "text-money-out")}><Money kobo={book.balance_kobo} /></p>
            {book.balance_kobo < 0 && <p className="mt-1.5 text-[13px] font-semibold text-money-out">Overdrawn</p>}
            {book.pending_kobo > 0 && <p className="mt-1.5 text-[13px] text-pending"><Money kobo={book.pending_kobo} /> waiting</p>}
          </div>
          <div className="rounded-2xl bg-money-in-tint/60 p-3.5">
            <p className="text-[12px] font-medium text-money-in">Total money in</p>
            <p className="mt-1 font-heading text-[18px] font-bold"><Money kobo={totalIn} /></p>
          </div>
          <div className="rounded-2xl bg-money-out-tint/60 p-3.5">
            <p className="text-[12px] font-medium text-money-out">Total money out</p>
            <p className="mt-1 font-heading text-[18px] font-bold"><Money kobo={totalOut} /></p>
          </div>
        </div>
      </section>

      {canManage || (isManager && isOwn) ? (
        <MoneyActions books={[{ bookId: book.book_id, name: member.display_name }]} fixedBookId={book.book_id} teamId={team.id} />
      ) : isOwn ? (
        <PayoutRequest bookId={book.book_id} teamId={team.id} />
      ) : null}

      <Panel title="History" flush>
        {history.length === 0 ? (
          <p className="border-t px-5 py-8 text-center text-sm text-ink-muted">No entries yet. Record Money in to start this book.</p>
        ) : (
          <div className="border-t">
            {[...months.entries()].map(([month, list]) => (
              <div key={month}>
                <p className="bg-surface-muted/60 px-5 py-2 text-[12px] font-semibold text-ink-muted">{month}</p>
                <ul className="divide-y">
                  {list.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 px-5 py-3.5">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.direction === "in" ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                        {e.direction === "in" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold">{e.direction === "in" ? "Money in" : "Money out"}</p>
                        <p className="truncate text-[13px] text-ink-muted">
                          {new Date(e.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                          {e.note ? ` · ${e.note}` : ""}
                        </p>
                        {e.receipt_path && urlFor.get(e.receipt_path) && (
                          <a href={urlFor.get(e.receipt_path)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
                            <Paperclip className="size-3.5" /> Receipt
                          </a>
                        )}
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
      </Panel>
    </div>
  )
}
