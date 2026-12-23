"use client"

import { useState, useTransition } from "react"
import { Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { addMember } from "@/app/(app)/actions"

export function AddMember({ teamId, parents }: { teamId: string; parents: { id: string; name: string; role: string }[] }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <>
      <Button size="xl" className="w-full" onClick={() => setOpen(true)}>
        <UserPlus /> Add member
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl pb-safe">
          <SheetHeader>
            <SheetTitle className="font-heading text-xl">Add member</SheetTitle>
            <SheetDescription>They get a book right away. They can sign in later with this phone number.</SheetDescription>
          </SheetHeader>
          <form
            className="space-y-4 px-4 pb-4"
            action={(fd) => start(async () => {
              const r = await addMember(fd)
              if (!r.ok) return void toast.error(r.error)
              toast.success("Member added")
              setOpen(false)
            })}
          >
            <input type="hidden" name="teamId" value={teamId} />
            <div>
              <Label htmlFor="name" className="mb-2 text-sm font-semibold">Full name</Label>
              <Input id="name" name="name" required placeholder="Kemi Adeyemi" className="h-12 text-[16px]" />
            </div>
            <div>
              <Label htmlFor="phone" className="mb-2 text-sm font-semibold">Phone <span className="font-normal text-ink-muted">(optional)</span></Label>
              <Input id="phone" name="phone" inputMode="tel" placeholder="0803 123 4567" className="h-12 text-[16px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="role" className="mb-2 text-sm font-semibold">Role</Label>
                <select id="role" name="role" defaultValue="member" className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px]">
                  <option value="member">Member</option>
                  <option value="subleader">Sub-leader</option>
                </select>
              </div>
              <div>
                <Label htmlFor="parentId" className="mb-2 text-sm font-semibold">Under</Label>
                <select id="parentId" name="parentId" defaultValue={parents.find((p) => p.role === "leader")?.id ?? ""} className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[16px]">
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" size="xl" className="w-full" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Add member
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
