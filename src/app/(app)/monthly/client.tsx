"use client"

import { useState, useTransition } from "react"
import { ArrowRight, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, PSelect, inputClass } from "@/components/pursa/field"
import { addMonthlyItem, payCharge, stopMonthlyItem } from "@/app/(app)/actions"

type Preset = { name: string; amount: string; day: string; hint: string }
export const PRESETS: Preset[] = [
  { name: "Upkeep", amount: "3000", day: "25", hint: "Monthly account maintenance" },
  { name: "PV", amount: "5000", day: "28", hint: "Personal volume to stay active" },
  { name: "Team dues", amount: "1000", day: "1", hint: "Contribution to team events" },
]
const ordinal = (n: number) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th")

export function AddItem({ teamId, variant = "button" }: { teamId: string; variant?: "button" | "templates" }) {
  const [preset, setPreset] = useState<Preset | null>(null)
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  const show = (p: Preset | null) => { setPreset(p); setOpen(true) }

  return (
    <>
      {variant === "button" ? (
        <Button size="xl" className="rounded-xl px-5" onClick={() => show(null)}><Plus /> Add monthly item</Button>
      ) : (
        <div className="grid gap-3 border-t p-5 sm:grid-cols-3 sm:p-6">
          <p className="text-[13px] font-semibold text-ink-muted sm:col-span-3">Start from a common item</p>
          {PRESETS.map((p) => (
            <button key={p.name} type="button" onClick={() => show(p)}
              className="group flex items-center gap-3 rounded-2xl border bg-surface p-4 text-left transition-colors hover:border-brand dark:bg-surface-muted/30">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold">{p.name}</p>
                <p className="truncate text-[12px] text-ink-muted">₦{Number(p.amount).toLocaleString()} · due on the {ordinal(+p.day)}</p>
              </div>
              <ArrowRight className="size-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
            </button>
          ))}
        </div>
      )}
      <Modal open={open} onOpenChange={setOpen} title={preset ? `Add ${preset.name}` : "Add monthly item"}
        description="Every member in your team is charged this amount each month, and reminded before it's due.">
        <form key={preset?.name ?? "new"} className="space-y-4" action={(fd) => start(async () => {
          const r = await addMonthlyItem(fd)
          if (!r.ok) return void toast.error(r.error)
          toast.success(`${fd.get("name")} added`)
          setOpen(false)
        })}>
          <input type="hidden" name="teamId" value={teamId} />
          <Field label="Name" htmlFor="name"><Input id="name" name="name" defaultValue={preset?.name} placeholder="Upkeep" required autoFocus className={inputClass} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₦)" htmlFor="amount"><Input id="amount" name="amount" inputMode="decimal" defaultValue={preset?.amount} placeholder="3,000" required className={inputClass} /></Field>
            <Field label="Due day"><PSelect name="dueDay" defaultValue={preset?.day ?? "25"} options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `${ordinal(i + 1)} of the month` }))} /></Field>
          </div>
          <Button type="submit" size="xl" className="w-full rounded-xl" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Add item</Button>
        </form>
      </Modal>
    </>
  )
}

export function PayButton({ chargeId }: { chargeId: string }) {
  const [pending, start] = useTransition()
  return (
    <Button size="sm" variant="outline" className="rounded-lg" disabled={pending} onClick={() => start(async () => {
      const r = await payCharge(chargeId)
      if (r.ok) toast.success("Marked paid and taken from their book")
      else toast.error(r.error)
    })}>
      {pending ? <Loader2 className="animate-spin" /> : "Mark paid"}
    </Button>
  )
}

export function StopItem({ itemId }: { itemId: string }) {
  const [pending, start] = useTransition()
  return (
    <Button size="sm" variant="ghost" className="text-ink-muted" disabled={pending} onClick={() => start(async () => {
      const r = await stopMonthlyItem(itemId)
      if (r.ok) toast.success("Item stopped")
      else toast.error(r.error)
    })}>Stop</Button>
  )
}
