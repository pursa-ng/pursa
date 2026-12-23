"use client"

import { useState, useTransition } from "react"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { addMonthlyItem, payCharge, stopMonthlyItem } from "@/app/(app)/actions"

export function AddItem({ teamId }: { teamId: string }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <>
      <Button size="xl" className="w-full sm:w-auto" onClick={() => setOpen(true)}><Plus /> Add monthly item</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl pb-safe">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">Add monthly item</SheetTitle>
            <SheetDescription>Every member is charged this amount each month.</SheetDescription>
          </SheetHeader>
          <form className="space-y-4 px-4 pb-4" action={(fd) => start(async () => {
            const r = await addMonthlyItem(fd)
            if (!r.ok) return void toast.error(r.error)
            toast.success("Monthly item added")
            setOpen(false)
          })}>
            <input type="hidden" name="teamId" value={teamId} />
            <div>
              <Label htmlFor="name" className="mb-2 text-sm font-semibold">Name</Label>
              <Input id="name" name="name" placeholder="Upkeep" required className="h-12 text-[16px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="amount" className="mb-2 text-sm font-semibold">Amount (₦)</Label>
                <Input id="amount" name="amount" inputMode="decimal" placeholder="3,000" required className="h-12 text-[16px]" />
              </div>
              <div>
                <Label htmlFor="dueDay" className="mb-2 text-sm font-semibold">Due day</Label>
                <select id="dueDay" name="dueDay" defaultValue="25" className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px]">
                  {Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" size="xl" className="w-full" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Add item
            </Button>
          </form>
        </SheetContent>
      </Sheet>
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
