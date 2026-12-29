"use client"

import { useState, useTransition } from "react"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, PSelect, inputClass } from "@/components/pursa/field"
import { addMonthlyItem, payCharge, stopMonthlyItem } from "@/app/(app)/actions"

export function AddItem({ teamId }: { teamId: string }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <>
      <Button size="xl" className="rounded-xl px-5" onClick={() => setOpen(true)}><Plus /> Add monthly item</Button>
      <Modal open={open} onOpenChange={setOpen} title="Add monthly item" description="Every member in your team is charged this amount each month.">
        <form className="space-y-4" action={(fd) => start(async () => {
          const r = await addMonthlyItem(fd)
          if (!r.ok) return void toast.error(r.error)
          toast.success("Monthly item added")
          setOpen(false)
        })}>
          <input type="hidden" name="teamId" value={teamId} />
          <Field label="Name" htmlFor="name"><Input id="name" name="name" placeholder="Upkeep" required autoFocus className={inputClass} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₦)" htmlFor="amount"><Input id="amount" name="amount" inputMode="decimal" placeholder="3,000" required className={inputClass} /></Field>
            <Field label="Due day"><PSelect name="dueDay" defaultValue="25" options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}${["th","st","nd","rd"][((i + 1) % 100 - 20) % 10] || ["th","st","nd","rd"][(i + 1) % 100] || "th"} of the month` }))} /></Field>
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
    <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => {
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
