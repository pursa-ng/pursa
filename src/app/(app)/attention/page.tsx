import Link from "next/link"
import { AlertTriangle, ChevronRight, Hourglass, Paperclip } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { AllClearArt } from "@/components/pursa/illustrations"
import { PageHeader, Panel, RichEmpty, Stat } from "@/components/pursa/card"
import { initials } from "@/lib/initials"
import { loadBooks, requireTeam } from "@/lib/data"
import { Decide } from "./decide"

export const metadata = { title: "Needs attention" }

export default async function AttentionPage() {
  const { supabase, team, isManager } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const name = new Map(rows.map((r) => [r.book!.book_id, r.member.display_name]))
  const balance = new Map(rows.map((r) => [r.book!.book_id, r.book!.balance_kobo]))
  const { data: pending } = await supabase.from("entries").select("id, book_id, amount_kobo, note, created_at, receipt_path")
    .eq("team_id", team.id).eq("status", "pending").order("created_at", { ascending: false })
  const overdrawn = rows.filter((r) => r.book!.balance_kobo < 0)
  const waitingTotal = (pending ?? []).reduce((s, e) => s + e.amount_kobo, 0)
  const ago = (d: string) => {
    const h = Math.round((Date.now() - +new Date(d)) / 3_600_000)
    return h < 1 ? "Just now" : h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`
  }

  if (!(pending ?? []).length && !overdrawn.length) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Needs attention" subtitle="Payout requests waiting for you, and books that are overdrawn." />
        <RichEmpty art={<AllClearArt />} title="All clear. Nothing needs you right now."
          body="When a member asks for money out, or a book goes below ₦0, it shows up here so you can deal with it in one place. You'll also see a red count on the bell."
          steps={[
            { title: "Payout requests", body: "Approve or decline what members ask for." },
            { title: "Overdrawn books", body: "Members are reminded on the day you choose." },
            { title: "Waiting over a day?", body: "Pursa nudges you so nobody is left waiting." },
          ]} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Needs attention" subtitle="Payout requests waiting for you, and books that are overdrawn." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<Hourglass className="size-5" />} tone="pending" label="Payout requests" value={(pending ?? []).length} />
        <Stat icon={<Hourglass className="size-5" />} tone="pending" label="Total requested" value={<Money kobo={waitingTotal} />} />
        <Stat icon={<AlertTriangle className="size-5" />} tone={overdrawn.length ? "out" : "plain"} label="Overdrawn books" value={overdrawn.length} />
      </div>

      {(pending ?? []).length > 0 && (
        <Panel title="Payout requests" flush>
          <ul className="divide-y border-t">
            {(pending ?? []).map((e) => {
              const n = name.get(e.book_id) ?? "Member"
              const bal = balance.get(e.book_id) ?? 0
              return (
                <li key={e.id} className="p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pending-tint text-[13px] font-bold text-pending">{initials(n)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{n} <span className="font-normal text-ink-muted">asked for money out</span></p>
                      <p className="text-[13px] text-ink-muted">{ago(e.created_at)}{e.note ? ` · ${e.note}` : ""}</p>
                      <p className="mt-1 text-[12px] text-ink-muted">Balance now <Money kobo={bal} />{bal - e.amount_kobo < 0 && <span className="font-semibold text-money-out"> · would go overdrawn</span>}</p>
                      {e.receipt_path && <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-ink-muted"><Paperclip className="size-3" /> Receipt attached</p>}
                    </div>
                    <Money kobo={e.amount_kobo} className="font-heading text-[20px] font-bold" />
                  </div>
                  {isManager && <Decide entryId={e.id} />}
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      {overdrawn.length > 0 && (
        <Panel title="Overdrawn books" flush>
          <ul className="divide-y border-t">
            {overdrawn.map((r) => (
              <li key={r.member.id}>
                <Link href={`/books/${r.book!.book_id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40">
                  <span className="grid size-10 place-items-center rounded-xl bg-money-out-tint text-money-out"><AlertTriangle className="size-[18px]" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.member.display_name}</p>
                    <p className="text-[12px] text-ink-muted">Reminded on your chosen day until it&apos;s back above ₦0</p>
                  </div>
                  <Money kobo={r.book!.balance_kobo} tone="out" className="font-semibold" />
                  <ChevronRight className="size-4 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
