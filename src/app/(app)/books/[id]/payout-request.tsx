"use client"

import { useState, useTransition } from "react"
import { Loader2, Minus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { requestPayout } from "@/app/(app)/actions"

export function PayoutRequest({ bookId }: { bookId: string }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <>
      <Button variant="money-out" size="xl" className="w-full" onClick={() => setOpen(true)}>
        <Minus strokeWidth={2.75} /> Request money out
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl pb-safe">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">Request money out</SheetTitle>
            <SheetDescription>Your leader approves it before it comes off your book.</SheetDescription>
          </SheetHeader>
          <form
            className="space-y-4 px-4 pb-4"
            action={(fd) => start(async () => {
              const r = await requestPayout(fd)
              if (!r.ok) return void toast.error(r.error)
              toast.success("Request sent to your leader")
              setOpen(false)
            })}
          >
            <input type="hidden" name="bookId" value={bookId} />
            <div>
              <Label htmlFor="amount" className="mb-2 text-sm font-semibold">Amount</Label>
              <Input id="amount" name="amount" inputMode="decimal" placeholder="₦0" required className="h-12 text-[18px] font-semibold" />
            </div>
            <div>
              <Label htmlFor="note" className="mb-2 text-sm font-semibold">What it&apos;s for</Label>
              <Input id="note" name="note" placeholder="e.g. School fees" className="h-12 text-[16px]" />
            </div>
            <Button type="submit" size="xl" variant="money-out" className="w-full" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Send request
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
