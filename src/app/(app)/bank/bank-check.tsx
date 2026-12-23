"use client"

import { useTransition } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { recordBankCheck } from "@/app/(app)/actions"

export function BankCheck({ teamId, booksTotal }: { teamId: string; booksTotal: number }) {
  const [pending, start] = useTransition()
  return (
    <form className="space-y-4 rounded-xl border bg-card p-4" action={(fd) => start(async () => {
      const r = await recordBankCheck(fd)
      if (r.ok) toast.success("Bank check saved")
      else toast.error(r.error)
    })}>
      <h2 className="font-bold">Check now</h2>
      <input type="hidden" name="teamId" value={teamId} />
      <input type="hidden" name="booksTotal" value={booksTotal} />
      <div>
        <Label htmlFor="bank" className="mb-2 text-sm font-semibold">What your bank app shows (₦)</Label>
        <Input id="bank" name="bank" inputMode="decimal" placeholder="0" required className="h-12 text-[18px] font-semibold" />
      </div>
      <div>
        <Label htmlFor="note" className="mb-2 text-sm font-semibold">Note <span className="font-normal text-ink-muted">(optional)</span></Label>
        <Input id="note" name="note" placeholder="e.g. GTBank, end of month" className="h-12 text-[16px]" />
      </div>
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Save check
      </Button>
    </form>
  )
}
