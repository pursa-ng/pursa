"use client"

import { useState, useTransition } from "react"
import { Loader2, Minus, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { recordEntry } from "@/app/(app)/actions"
import { cn } from "@/lib/utils"

export type BookOption = { bookId: string; name: string }

/** Money in / Money out buttons that open the record sheet. */
export function MoneyActions({ books, fixedBookId }: { books: BookOption[]; fixedBookId?: string }) {
  const [dir, setDir] = useState<"in" | "out" | null>(null)
  const [pending, start] = useTransition()
  const fixed = fixedBookId ? books.find((b) => b.bookId === fixedBookId) : undefined

  function submit(fd: FormData) {
    start(async () => {
      const r = await recordEntry(fd)
      if (!r.ok) return void toast.error(r.error)
      toast.success(dir === "in" ? "Money in recorded" : "Money out recorded")
      setDir(null)
    })
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="money-in" size="xl" onClick={() => setDir("in")}>
          <Plus strokeWidth={2.75} /> Money in
        </Button>
        <Button variant="money-out" size="xl" onClick={() => setDir("out")}>
          <Minus strokeWidth={2.75} /> Money out
        </Button>
      </div>

      <Sheet open={dir !== null} onOpenChange={(o) => !o && setDir(null)}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl pb-safe">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">{dir === "out" ? "Money out" : "Money in"}</SheetTitle>
            <SheetDescription>
              {dir === "out" ? "Money you paid out from what you hold." : "Money you received and now hold for a member."}
            </SheetDescription>
          </SheetHeader>
          <form action={submit} className="space-y-4 px-4 pb-4">
            <input type="hidden" name="direction" value={dir ?? "in"} />
            {fixed ? (
              <input type="hidden" name="bookId" value={fixed.bookId} />
            ) : (
              <div>
                <Label htmlFor="bookId" className="mb-2 text-sm font-semibold">Whose book</Label>
                <select
                  id="bookId"
                  name="bookId"
                  required
                  defaultValue=""
                  className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px]"
                >
                  <option value="" disabled>Choose a member</option>
                  {books.map((b) => (
                    <option key={b.bookId} value={b.bookId}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <Label htmlFor="amount" className="mb-2 text-sm font-semibold">Amount</Label>
              <div className="flex h-12 items-center overflow-hidden rounded-lg border border-input bg-card focus-within:ring-3 focus-within:ring-ring/40">
                <span className="px-3 text-lg font-semibold text-ink-muted">₦</span>
                <Input id="amount" name="amount" inputMode="decimal" placeholder="0" required autoFocus
                  className="h-full rounded-none border-0 bg-transparent pl-0 text-[18px] font-semibold shadow-none focus-visible:ring-0" />
              </div>
            </div>
            <div>
              <Label htmlFor="note" className="mb-2 text-sm font-semibold">Note <span className="font-normal text-ink-muted">(optional)</span></Label>
              <Input id="note" name="note" placeholder={dir === "out" ? "e.g. Upkeep for December" : "e.g. Bonus from company"} className="h-12 text-[16px]" />
            </div>
            <Button type="submit" size="xl" variant={dir === "out" ? "money-out" : "money-in"} className={cn("w-full")} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} {dir === "out" ? "Record money out" : "Record money in"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
