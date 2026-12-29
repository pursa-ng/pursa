"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, PSelect, inputClass } from "@/components/pursa/field"
import { addMember } from "@/app/(app)/actions"

export function AddMember({ teamId, parents, defaultParent }: { teamId: string; parents: { id: string; name: string; role: string }[]; defaultParent: string }) {
  const params = useSearchParams()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  useEffect(() => { if (params.get("add") === "1") setOpen(true) }, [params])
  const close = () => { setOpen(false); if (params.get("add")) router.replace("/team") }
  return (
    <>
      <Button size="xl" className="rounded-xl px-5" onClick={() => setOpen(true)}><UserPlus /> Add member</Button>
      <Modal open={open} onOpenChange={(o) => (o ? setOpen(true) : close())} title="Add member"
        description="They get a book straight away, and can sign in later with this phone number.">
        <form className="space-y-4" action={(fd) => start(async () => {
          const r = await addMember(fd)
          if (!r.ok) return void toast.error(r.error)
          toast.success(`${String(fd.get("name")).split(" ")[0]} added`)
          close()
        })}>
          <input type="hidden" name="teamId" value={teamId} />
          <Field label="Full name" htmlFor="name"><Input id="name" name="name" required placeholder="Kemi Adeyemi" autoFocus className={inputClass} /></Field>
          <Field label="Phone number" htmlFor="phone" hint="Optional, but needed for them to sign in and get reminders.">
            <Input id="phone" name="phone" inputMode="tel" placeholder="0803 123 4567" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Role"><PSelect name="role" defaultValue="member" options={[{ value: "member", label: "Member" }, { value: "subleader", label: "Sub-leader", hint: "Manages their own branch" }]} /></Field>
            <Field label="Under"><PSelect name="parentId" defaultValue={defaultParent} options={parents.map((p) => ({ value: p.id, label: p.name, hint: p.role === "leader" ? "Leader" : "Sub-leader" }))} /></Field>
          </div>
          <Button type="submit" size="xl" className="w-full rounded-xl" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Add member</Button>
        </form>
      </Modal>
    </>
  )
}
