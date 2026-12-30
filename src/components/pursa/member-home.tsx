import Link from "next/link"
import { ArrowDownLeft, ArrowUpRight, CalendarClock } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { Panel } from "@/components/pursa/card"
import { PayoutRequest } from "@/app/(app)/books/[id]/payout-request"
import { firstName, type requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"

/** What a member sees: their own balance, a payout request button, their history and monthly items. */
export async function MemberHome({ ctx }: { ctx: Awaited<ReturnType<typeof requireTeam>> }) {
  const { supabase, team, me, profile } = ctx
  const { data: book } = await supabase.from("book_balances").select("book_id, balance_kobo, pending_kobo").eq("member_id", me.id).maybeSingle()
  const [{ data: entries }, { data: charges }, { data: leader }] = await Promise.all([
    book ? supabase.from("entries").select("id, direction, amount_kobo, note, status, created_at").eq("book_id", book.book_id).order("created_at", { ascending: false }).limit(8) : Promise.resolve({ data: [] }),
    supabase.from("monthly_charges").select("id, amount_kobo, status, monthly_items(name, due_day)").eq("member_id", me.id).neq("status", "paid").limit(5),
    supabase.from("team_members").select("display_name").eq("team_id", team.id).eq("role", "leader").maybeSingle(),
  ])
  const bal = book?.balance_kobo ?? 0
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="pt-1">
        <h1 className="font-heading text-[24px] leading-tight font-bold lg:text-[30px]">Hi, {firstName(profile?.full_name ?? me.display_name)}</h1>
        <p className="mt-0.5 text-[14px] text-ink-muted">{leader?.display_name ?? "Your leader"} keeps your book in {team.name}.</p>
      </div>
      <section className="fold relative rounded-3xl bg-navy p-6 text-white">
        <div className="relative z-10">
          <p className="text-sm text-white/75">Your balance</p>
          <p className={cn("mt-2 font-heading text-[38px] leading-none font-bold", bal < 0 && "text-[#ffb4a8]")}><Money kobo={bal} /></p>
          {bal < 0 && <p className="mt-2 text-sm text-[#ffb4a8]">Your book is overdrawn</p>}
          {(book?.pending_kobo ?? 0) > 0 && <p className="mt-2 text-sm text-sunflower"><Money kobo={book!.pending_kobo} /> waiting for approval</p>}
        </div>
      </section>
      {book && <PayoutRequest bookId={book.book_id} teamId={team.id} />}

      {(charges ?? []).length > 0 && (
        <Panel title="Coming up">
          <ul className="space-y-2.5">
            {(charges ?? []).map((c) => {
              const item = c.monthly_items as unknown as { name: string; due_day: number } | null
              return (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-pending-tint text-pending"><CalendarClock className="size-4" /></span>
                  <p className="flex-1 text-[14px]"><span className="font-semibold">{item?.name}</span> <span className="text-ink-muted">· due on the {item?.due_day}</span></p>
                  <Money kobo={c.amount_kobo} className="text-[14px] font-semibold" />
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      <Panel title="Your history" href={book ? `/books/${book.book_id}` : undefined} actionLabel="Full statement" flush>
        {(entries ?? []).length ? (
          <ul className="divide-y border-t">
            {(entries ?? []).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.direction === "in" ? "bg-money-in-tint text-money-in" : "bg-money-out-tint text-money-out")}>
                  {e.direction === "in" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{e.direction === "in" ? "Money in" : "Money out"}</p>
                  <p className="truncate text-[12px] text-ink-muted">{new Date(e.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}{e.note ? ` · ${e.note}` : ""}</p>
                </div>
                <div className="text-right">
                  <Money kobo={e.direction === "in" ? e.amount_kobo : -e.amount_kobo} signed tone={e.status === "approved" ? (e.direction === "in" ? "in" : "out") : "plain"} className={cn("text-[14px] font-semibold", e.status === "rejected" && "line-through opacity-60")} />
                  {e.status !== "approved" && <p className={cn("text-[11px]", e.status === "pending" ? "text-pending" : "text-ink-muted")}>{e.status === "pending" ? "Waiting" : "Declined"}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="border-t px-5 py-6 text-center text-sm text-ink-muted">Nothing yet. Entries your leader records will show here.</p>}
      </Panel>
      <p className="text-center text-[12px] text-ink-muted">Questions about your book? <Link href="/team" className="font-semibold text-brand">See your team</Link></p>
    </div>
  )
}
