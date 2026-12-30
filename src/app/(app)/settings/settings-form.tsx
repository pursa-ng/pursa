"use client"

import { useTransition } from "react"
import { useTheme } from "next-themes"
import { Loader2, Monitor, Moon, Sun } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Field, PSelect, inputClass } from "@/components/pursa/field"
import { useHideBalance } from "@/components/pursa/money"
import { updateSettings } from "@/app/(app)/actions"
import { cn } from "@/lib/utils"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(11,22,48,0.04)] sm:p-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
      <div>
        <h2 className="font-heading text-[16px] font-bold">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-ink-muted">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export function SettingsForm(p: {
  teamId: string; isOwner: boolean; fullName: string; phone: string; teamName: string
  overdraftDay: number; foreignWithdrawals: string; role: string
}) {
  const [pending, start] = useTransition()
  const { theme: t, setTheme } = useTheme()
  const theme = t ?? "system"
  const { hidden, toggle } = useHideBalance()
  return (
    <div className="space-y-5">
      <form className="space-y-5" action={(fd) => start(async () => {
        const r = await updateSettings(fd)
        if (r.ok) toast.success("Settings saved")
        else toast.error(r.error)
      })}>
        <input type="hidden" name="teamId" value={p.teamId} />
        <Section title="Your profile" description="How you appear to your team.">
          <Field label="Full name" htmlFor="fullName"><Input id="fullName" name="fullName" defaultValue={p.fullName} className={inputClass} /></Field>
          <Field label="Phone number" hint="You sign in with this number. To change it, contact Pursa support.">
            <div className="flex h-12 items-center rounded-xl border bg-surface-muted/50 px-3.5 text-[15px] text-ink-muted">{p.phone ? `+${p.phone.replace(/^\+/, "")}` : "—"}</div>
          </Field>
        </Section>

        {p.role !== "member" && (
          <Section title="Team" description={p.isOwner ? "Settings for everyone in your team." : "Only the team leader can change these."}>
            <Field label="Team name" htmlFor="teamName"><Input id="teamName" name="teamName" defaultValue={p.teamName} disabled={!p.isOwner} className={inputClass} /></Field>
            <Field label="Overdraft reminder day" hint="Members with an overdrawn book get a reminder on this day.">
              <PSelect name="overdraftDay" defaultValue={String(p.overdraftDay)} disabled={!p.isOwner} options={DAYS.map((d, i) => ({ value: String(i), label: d }))} />
            </Field>
            <Field label="Members · foreign withdrawals" hint="When a member asks for money out to a foreign account.">
              <PSelect name="foreignWithdrawals" defaultValue={p.foreignWithdrawals} disabled={!p.isOwner} options={[
                { value: "approve", label: "Ask me to approve" }, { value: "allow", label: "Allow" }, { value: "block", label: "Don't allow" }]} />
            </Field>
          </Section>
        )}

        <div className="flex justify-end">
          <Button type="submit" size="xl" className="w-full rounded-xl px-6 sm:w-auto" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Save changes</Button>
        </div>
      </form>

      <Section title="Appearance" description="Choose how Pursa looks on this device.">
        <div className="grid grid-cols-3 gap-2">
          {([["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", Monitor, "Automatic"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" onClick={() => setTheme(v)}
              className={cn("flex flex-col items-center gap-2 rounded-xl border-2 py-4 text-[13px] font-semibold transition-colors",
                theme === v ? "border-brand bg-brand/5 text-brand" : "border-border text-ink-muted hover:border-border-strong")}>
              <Icon className="size-5" /> {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Privacy" description="For when you open Pursa around other people.">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-[15px] font-semibold">Hide balances</span>
            <span className="block text-[13px] text-ink-muted">Shows ₦•••••• instead of amounts on this device.</span>
          </span>
          <Switch checked={hidden} onCheckedChange={toggle} />
        </label>
      </Section>
    </div>
  )
}
