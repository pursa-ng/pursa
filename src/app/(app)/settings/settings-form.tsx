"use client"

import { useTransition } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { updateSettings } from "@/app/(app)/actions"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const select = "h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px] disabled:opacity-60"

export function SettingsForm(p: {
  teamId: string; isOwner: boolean; fullName: string; phone: string; teamName: string
  overdraftDay: number; foreignWithdrawals: string
}) {
  const [pending, start] = useTransition()
  return (
    <form
      className="space-y-6"
      action={(fd) => start(async () => {
        const r = await updateSettings(fd)
        if (r.ok) toast.success("Settings saved")
        else toast.error(r.error)
      })}
    >
      <input type="hidden" name="teamId" value={p.teamId} />
      <section className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="font-bold">You</h2>
        <div>
          <Label htmlFor="fullName" className="mb-2 text-sm font-semibold">Full name</Label>
          <Input id="fullName" name="fullName" defaultValue={p.fullName} className="h-12 text-[16px]" />
        </div>
        <div>
          <Label className="mb-2 text-sm font-semibold">Phone</Label>
          <p className="text-[15px] text-ink-muted">{p.phone ? `+${p.phone.replace(/^\+/, "")}` : "—"}</p>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="font-bold">Team</h2>
        <div>
          <Label htmlFor="teamName" className="mb-2 text-sm font-semibold">Team name</Label>
          <Input id="teamName" name="teamName" defaultValue={p.teamName} disabled={!p.isOwner} className="h-12 text-[16px]" />
        </div>
        <div>
          <Label htmlFor="overdraftDay" className="mb-2 text-sm font-semibold">Overdraft reminder day</Label>
          <select id="overdraftDay" name="overdraftDay" defaultValue={p.overdraftDay} disabled={!p.isOwner} className={select}>
            {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
          <p className="mt-2 text-[13px] text-ink-muted">Members with an overdrawn book get a reminder on this day.</p>
        </div>
        <div>
          <Label htmlFor="foreignWithdrawals" className="mb-2 text-sm font-semibold">Members · foreign withdrawals</Label>
          <select id="foreignWithdrawals" name="foreignWithdrawals" defaultValue={p.foreignWithdrawals} disabled={!p.isOwner} className={select}>
            <option value="approve">Ask me to approve</option>
            <option value="allow">Allow</option>
            <option value="block">Don&apos;t allow</option>
          </select>
        </div>
        {!p.isOwner && <p className="text-[13px] text-ink-muted">Only the team owner can change team settings.</p>}
      </section>

      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Save changes
      </Button>
    </form>
  )
}
