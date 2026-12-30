"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { decideEntry } from "@/app/(app)/actions"

export function Decide({ entryId }: { entryId: string }) {
  const [pending, start] = useTransition()
  const go = (d: "approved" | "rejected") =>
    start(async () => {
      const r = await decideEntry(entryId, d)
      if (!r.ok) return void toast.error(r.error)
      toast.success(d === "approved" ? "Approved. It's now off their book." : "Declined")
    })
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:ml-14 sm:max-w-sm">
      <Button variant="outline" className="h-11 rounded-xl" disabled={pending} onClick={() => go("rejected")}>Decline</Button>
      <Button className="h-11 rounded-xl" disabled={pending} onClick={() => go("approved")}>Approve</Button>
    </div>
  )
}
