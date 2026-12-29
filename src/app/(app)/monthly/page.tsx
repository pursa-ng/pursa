import { Money } from "@/components/pursa/money"
import { loadBooks, requireTeam } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/pursa/card"
import { AddItem, PayButton, StopItem } from "./client"

export const metadata = { title: "Monthly items" }

export default async function MonthlyPage() {
  const { supabase, team, isManager, me } = await requireTeam()
  const now = new Date()
  const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
  const monthName = now.toLocaleDateString("en-NG", { month: "long", year: "numeric" })

  const { data: items } = await supabase.from("monthly_items").select("id, name, amount_kobo, due_day").eq("team_id", team.id).eq("active", true).order("created_at")
  const members = (await loadBooks(supabase, team.id)).filter((r) => r.book && r.member.role !== "leader").map((r) => r.member)

  // Make sure every member has this month's charge for every active item.
  if (isManager && items?.length && members.length) {
    await supabase.from("monthly_charges").upsert(
      items.flatMap((it) => members.map((m) => ({ team_id: team.id, monthly_item_id: it.id, member_id: m.id, period, amount_kobo: it.amount_kobo }))),
      { onConflict: "monthly_item_id,member_id,period", ignoreDuplicates: true }
    )
  }
  const { data: charges } = await supabase.from("monthly_charges").select("id, monthly_item_id, member_id, amount_kobo, status").eq("team_id", team.id).eq("period", period)
  const name = new Map(members.map((m) => [m.id, m.display_name]))

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Monthly items" subtitle="Regular amounts like Upkeep or PV, taken from members' books each month."
        action={me.role === "leader" ? <AddItem teamId={team.id} /> : undefined} />
      {!(items ?? []).length && <p className="rounded-xl border bg-card p-5 text-center text-sm text-ink-muted">No monthly items yet.</p>}

      {(items ?? []).map((it) => {
        const list = (charges ?? []).filter((c) => c.monthly_item_id === it.id)
        const paid = list.filter((c) => c.status === "paid").length
        const late = now.getDate() > it.due_day
        return (
          <section key={it.id} className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
            <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
              <div>
                <p className="font-bold">{it.name}</p>
                <p className="text-[13px] text-ink-muted"><Money kobo={it.amount_kobo} /> · due on the {ordinal(it.due_day)} · {paid}/{list.length} paid for {monthName}</p>
              </div>
              {me.role === "leader" && <StopItem itemId={it.id} />}
            </div>
            {list.length === 0 ? (
              <p className="px-4 py-3 text-sm text-ink-muted">Add members to start tracking this item.</p>
            ) : (
              <ul className="divide-y">
                {list.map((c) => {
                  const status = c.status === "paid" ? "paid" : late ? "late" : "due"
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                      <p className="flex-1 truncate text-[15px] font-medium">{name.get(c.member_id) ?? "Member"}</p>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                        status === "paid" && "bg-surface-muted text-ink-muted",
                        status === "due" && "bg-pending-tint text-pending",
                        status === "late" && "bg-money-out-tint text-money-out")}>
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
  )
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
