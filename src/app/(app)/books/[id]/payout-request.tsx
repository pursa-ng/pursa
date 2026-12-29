"use client"

import { useState, useTransition } from "react"
import { Loader2, Minus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, inputClass } from "@/components/pursa/field"
import { useReceipt } from "@/components/pursa/money-sheet"
import { requestPayout } from "@/app/(app)/actions"

export function PayoutRequest({ bookId, teamId }: { bookId: string; teamId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="money-out" size="xl" className="w-full rounded-xl" onClick={() => setOpen(true)}>
        <Minus strokeWidth={2.75} /> Request money out
      </Button>
      {open && <RequestDialog bookId={bookId} teamId={teamId} onClose={() => setOpen(false)} />}
    </>
  )
}

function RequestDialog({ bookId, teamId, onClose }: { bookId: string; teamId: string; onClose: () => void }) {
  const [pending, start] = useTransition()
  const receipt = useReceipt(teamId)
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Request money out" description="Your leader approves it before it comes off your book.">
      <form className="space-y-4" action={(fd) => start(async () => {
        try { const p = await receipt.upload(); if (p) fd.set("receiptPath", p) } catch (e) { return void toast.error((e as Error).message) }
        const r = await requestPayout(fd)
        if (!r.ok) return void toast.error(r.error)
        toast.success("Request sent to your leader")
        onClose()
      })}>
        <input type="hidden" name="bookId" value={bookId} />
        <Field label="Amount (₦)" htmlFor="amount">
          <Input id="amount" name="amount" inputMode="decimal" placeholder="0" required autoFocus className={`${inputClass} font-heading text-[20px] font-bold`} />
        </Field>
        <Field label="What it's for" htmlFor="note">
          <Input id="note" name="note" placeholder="e.g. School fees" className={inputClass} />
        </Field>
        {receipt.ui}
        <Button type="submit" size="xl" variant="money-out" className="w-full rounded-xl" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Send request
        </Button>
      </form>
    </Modal>
  )
}
