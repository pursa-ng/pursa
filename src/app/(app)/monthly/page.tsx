import { CalendarClock, CheckCircle2, Clock } from "lucide-react"
import { Money } from "@/components/pursa/money"
import { CalendarArt } from "@/components/pursa/illustrations"
import { PageHeader, RichEmpty, Stat } from "@/components/pursa/card"
import { initials } from "@/lib/initials"
import { loadBooks, requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"
import { AddItem, PayButton, StopItem } from "./client"

export const metadata = { title: "Monthly items" }
const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th")

export default async function MonthlyPage() {
  const { supabase, team, isManager, me } = await requireTeam()
  const isLeader = me.role === "leader"
  const now = new Date()
  const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
  const monthName = now.toLocaleDateString("en-NG", { month: "long" })

  const { data: items } = await supabase.from("monthly_items").select("id, name, amount_kobo, due_day").eq("team_id", team.id).eq("active", true).order("created_at")
  const members = (await loadBooks(supabase, team.id)).filter((r) => r.book && r.member.role !== "leader").map((r) => r.member)
  if (isManager && items?.length && members.length) {
    await supabase.from("monthly_charges").upsert(
      items.flatMap((it) => members.map((m) => ({ team_id: team.id, monthly_item_id: it.id, member_id: m.id, period, amount_kobo: it.amount_kobo }))),
      { onConflict: "monthly_item_id,member_id,period", ignoreDuplicates: true }
    )
  }
  const { data: charges } = await supabase.from("monthly_charges").select("id, monthly_item_id, member_id, amount_kobo, status").eq("team_id", team.id).eq("period", period)
  const name = new Map(members.map((m) => [m.id, m.display_name]))
  const all = charges ?? []
  const collected = all.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount_kobo, 0)
  const outstanding = all.filter((c) => c.status !== "paid").reduce((s, c) => s + c.amount_kobo, 0)
  const hasItems = (items ?? []).length > 0

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Monthly items" subtitle="Regular amounts like Upkeep or PV, taken from members' books each month."
        action={isLeader && hasItems ? <AddItem teamId={team.id} /> : undefined} />

      {!hasItems ? (
        <RichEmpty art={<CalendarArt />} title="Track Upkeep, PV and dues without a spreadsheet"
          body="Add an item once. Every month Pursa lists who has paid and who hasn't, reminds members before the due date, and takes it from their book when you mark it paid."
          steps={[
            { title: "Add an item", body: "Set the amount and the day it's due each month." },
            { title: "Members are reminded", body: "Three days before, and on the day if it's still unpaid." },
            { title: "Mark it paid", body: "One tap records it as Money out on their book." },
          ]}
          action={isLeader ? <AddItem teamId={team.id} /> : <p className="text-sm text-ink-muted">Your leader sets up monthly items.</p>}>
          {isLeader && <AddItem teamId={team.id} variant="templates" />}
        </RichEmpty>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={<CalendarClock className="size-5" />} label={`Active item${items!.length === 1 ? "" : "s"}`} value={items!.length} />
            <Stat icon={<CheckCircle2 className="size-5" />} tone="in" label={`Collected in ${monthName}`} value={<Money kobo={collected} />} />
            <Stat icon={<Clock className="size-5" />} tone="pending" label="Still to collect" value={<Money kobo={outstanding} />} />
          </div>

          {(items ?? []).map((it) => {
            const list = all.filter((c) => c.monthly_item_id === it.id)
            const paid = list.filter((c) => c.status === "paid").length
            const late = now.getDate() > it.due_day
            const pct = list.length ? Math.round((paid / list.length) * 100) : 0
            return (
              <section key={it.id} className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
                <div className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand/10 text-brand"><CalendarClock className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-[17px] font-bold">{it.name}</p>
                    <p className="text-[13px] text-ink-muted"><Money kobo={it.amount_kobo} /> each · due on the {ordinal(it.due_day)}</p>
                  </div>
                  <div className="w-40">
                    <div className="flex justify-between text-[12px]"><span className="text-ink-muted">{monthName}</span><span className="font-semibold">{paid}/{list.length} paid</span></div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted"><div className="h-full rounded-full bg-money-in" style={{ width: `${pct}%` }} /></div>
                  </div>
                  {isLeader && <StopItem itemId={it.id} />}
                </div>
                {list.length === 0 ? (
                  <p className="border-t px-5 py-4 text-sm text-ink-muted">Add members to your team and they&apos;ll appear here.</p>
                ) : (
                  <ul className="divide-y border-t">
                    {list.map((c) => {
                      const status = c.status === "paid" ? "paid" : late ? "late" : "due"
                      const n = name.get(c.member_id) ?? "Member"
                      return (
                        <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                          <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-[12px] font-bold text-navy dark:text-sky">{initials(n)}</span>
                          <p className="min-w-0 flex-1 truncate text-[15px] font-medium">{n}</p>
                          <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold",
                            status === "paid" && "bg-surface-muted text-ink-muted", status === "due" && "bg-pending-tint text-pending", status === "late" && "bg-money-out-tint text-money-out")}>
                            {status === "paid" ? "✓ Paid" : status === "late" ? "Late" : "Due soon"}
                          </span>
                          {isManager && status !== "paid" && <PayButton chargeId={c.id} />}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
