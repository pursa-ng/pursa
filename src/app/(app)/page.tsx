import Link from "next/link"
import { AlertTriangle, Hourglass, ChevronRight, ReceiptText, UserPlus } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Mark } from "@/components/pursa/logo"
import { Money } from "@/components/pursa/money"
import { HoldingCard } from "@/components/pursa/holding-card"
import { MoneyActions } from "@/components/pursa/money-sheet"
import { BookRow } from "@/components/pursa/book-row"
import { firstName, loadBooks, requireTeam } from "@/lib/data"
import { formatNairaServer } from "@/lib/format"

export default async function HomePage() {
  const { supabase, team, me, profile, isManager } = await requireTeam()
  const rows = await loadBooks(supabase, team.id)
  const visible = rows.filter((r) => r.book)

  const since = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const [{ data: pending }, { data: recentIn }] = await Promise.all([
    supabase.from("entries").select("id, book_id, amount_kobo, note, created_at").eq("team_id", team.id).eq("status", "pending").order("created_at", { ascending: false }).limit(10),
    supabase.from("entries").select("amount_kobo").eq("team_id", team.id).eq("status", "approved").eq("direction", "in").gte("created_at", since),
  ])

  const holding = visible.reduce((s, r) => s + (r.book?.balance_kobo ?? 0), 0)
  const in30 = (recentIn ?? []).reduce((s, e) => s + e.amount_kobo, 0)
  const nameByBook = new Map(visible.map((r) => [r.book!.book_id, r.member.display_name]))
  const overdrawn = visible.filter((r) => (r.book?.balance_kobo ?? 0) < 0)

  const attention = [
    ...(pending ?? []).map((e) => ({ id: e.id, kind: "approval" as const, title: `${firstName(nameByBook.get(e.book_id))} asked for a payout`, detail: "Waiting for your approval", amount: -e.amount_kobo })),
    ...overdrawn.map((r) => ({ id: r.book!.book_id, kind: "overdrawn" as const, title: `${firstName(r.member.display_name)} is overdrawn`, detail: "Reminder goes on your chosen day", amount: r.book!.balance_kobo })),
  ]

  const recent = [...visible]
    .sort((a, b) => (b.book?.last_entry_at ?? b.member.created_at).localeCompare(a.book?.last_entry_at ?? a.member.created_at))
    .slice(0, 6)

  const options = visible.map((r) => ({ bookId: r.book!.book_id, name: r.member.display_name + (r.member.id === me.id ? " (you)" : "") }))

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
     <div className="space-y-6">
      <header className="flex items-center gap-2.5">
        <Mark className="h-5 lg:hidden dark:hidden" />
        <Mark onDark className="hidden h-5 dark:block lg:dark:hidden" />
        <div className="min-w-0">
          <p className="text-[15px] leading-tight font-semibold lg:text-[26px] lg:font-bold">Hi, {firstName(profile?.full_name ?? me.display_name)}</p>
          <p className="truncate text-[12px] text-ink-muted">{team.name}</p>
        </div>
      </header>

      <HoldingCard kobo={holding} books={visible.length} line={in30 > 0 ? `${formatNairaServer(in30)} in this month` : ""} />

      {isManager && <MoneyActions books={options} />}

      {attention.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-[17px] font-bold">Needs attention</h2>
            <Link href="/attention" className="text-sm font-semibold text-brand">See all</Link>
          </div>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {attention.slice(0, 3).map((a) => (
              <li key={a.id}>
                <Link href="/attention" className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                  <span className={a.kind === "overdrawn" ? "grid size-10 shrink-0 place-items-center rounded-full bg-money-out-tint text-money-out" : "grid size-10 shrink-0 place-items-center rounded-full bg-pending-tint text-pending"}>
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
        </section>
      )}

     </div>
     <div className="space-y-6 lg:pt-[52px]">
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[17px] font-bold">Recent books</h2>
          {isManager && <Link href="/team" className="text-sm font-semibold text-brand">Add member</Link>}
        </div>
        {visible.length <= 1 && isManager ? (
          <div className="rounded-xl border bg-card p-5 text-center">
            <UserPlus className="mx-auto size-7 text-brand" />
            <p className="mt-2 font-semibold">Add your first member</p>
            <p className="mt-1 text-[13px] text-ink-muted">Each member gets a book that shows what you hold for them.</p>
            <Link href="/team" className={buttonVariants({ className: "mt-4 h-10 px-4" })}>Add member</Link>
          </div>
        ) : (
          <>
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {recent.map((r) => <BookRow key={r.member.id} member={r.member} book={r.book} />)}
            </ul>
            <Link href="/books" className="mt-3 block text-center text-sm font-semibold text-brand">View all books</Link>
          </>
        )}
      </section>

      {isManager && (
        <section className="rounded-xl border-2 border-dashed border-border-strong bg-card p-5 text-center">
          <ReceiptText className="mx-auto size-7 text-brand" />
          <p className="mt-2 font-semibold">Drop a receipt</p>
          <p className="mt-1 text-[13px] text-ink-muted">Reading bank receipts automatically is coming soon. For now, record it with Money in or Money out.</p>
        </section>
      )}
     </div>
    </div>
  )
}
