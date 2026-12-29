"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import { Download, Loader2, MessageCircle, MoreHorizontal, Pencil, UserMinus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, PSelect, inputClass, type Option } from "@/components/pursa/field"
import { archiveMember, updateMember } from "@/app/(app)/actions"
import { useRouter } from "next/navigation"

type M = { id: string; name: string; phone: string | null; role: string; parentId: string | null; onPursa: boolean }

export function MemberActions({ member, bookId, parents, canManage, balance, teamName }: {
  member: M; bookId: string; parents: Option[]; canManage: boolean; balance: number; teamName: string
}) {
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState(false)
  const invite = member.phone && !member.onPursa
    ? `https://wa.me/${member.phone}?text=${encodeURIComponent(`Hi ${member.name.split(" ")[0]}, I keep your book for ${teamName} on Pursa. Sign in with this phone number to see your balance and history: ${typeof window !== "undefined" ? window.location.origin : "https://pursa-app.netlify.app"}/login`)}`
    : null
  const item = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
  return (
    <div className="flex items-center gap-2">
      {invite && (
        <a href={invite} target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-2 rounded-xl border bg-card px-3.5 text-sm font-semibold hover:bg-muted sm:inline-flex">
          <MessageCircle className="size-4 text-money-in" /> Invite
        </a>
      )}
      <Menu.Root>
        <Menu.Trigger className="grid size-10 place-items-center rounded-xl border bg-card hover:bg-muted" aria-label="More actions">
          <MoreHorizontal className="size-[18px]" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="end" className="z-[60]">
            <Menu.Popup className="w-56 rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,transform] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <Menu.Item render={<Link href={`/statement/${bookId}`} target="_blank" />} className={item}><Download className="size-4 text-ink-muted" /> Download statement</Menu.Item>
              {invite && <Menu.Item render={<a href={invite} target="_blank" rel="noreferrer" />} className={item}><MessageCircle className="size-4 text-money-in" /> Invite on WhatsApp</Menu.Item>}
              {canManage && <Menu.Item onClick={() => setEdit(true)} className={item}><Pencil className="size-4 text-ink-muted" /> Edit member</Menu.Item>}
              {canManage && <><Menu.Separator className="my-1 h-px bg-border" />
                <Menu.Item onClick={() => setRemove(true)} className={`${item} text-money-out data-highlighted:bg-money-out-tint`}><UserMinus className="size-4" /> Remove member</Menu.Item></>}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {edit && <EditDialog member={member} parents={parents} onClose={() => setEdit(false)} />}
      {remove && <RemoveDialog member={member} balance={balance} onClose={() => setRemove(false)} />}
    </div>
  )
}

function EditDialog({ member, parents, onClose }: { member: M; parents: Option[]; onClose: () => void }) {
  const [pending, start] = useTransition()
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Edit member">
      <form className="space-y-4" action={(fd) => start(async () => {
        const r = await updateMember(fd)
        if (!r.ok) return void toast.error(r.error)
        toast.success("Member updated")
        onClose()
      })}>
        <input type="hidden" name="memberId" value={member.id} />
        <Field label="Full name" htmlFor="name"><Input id="name" name="name" defaultValue={member.name} required className={inputClass} /></Field>
        <Field label="Phone" htmlFor="phone" hint="They sign in to Pursa with this number.">
          <Input id="phone" name="phone" inputMode="tel" defaultValue={member.phone ? `0${member.phone.slice(3)}` : ""} placeholder="0803 123 4567" className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role"><PSelect name="role" defaultValue={member.role} options={[{ value: "member", label: "Member" }, { value: "subleader", label: "Sub-leader" }]} /></Field>
          <Field label="Under"><PSelect name="parentId" defaultValue={member.parentId ?? undefined} options={parents} /></Field>
        </div>
        <Button type="submit" size="xl" className="w-full rounded-xl" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Save changes</Button>
      </form>
    </Modal>
  )
}

function RemoveDialog({ member, balance, onClose }: { member: M; balance: number; onClose: () => void }) {
  const [pending, start] = useTransition()
  const router = useRouter()
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title={`Remove ${member.name.split(" ")[0]}?`}
      description="Their book and history are kept for your records, but they leave your team list.">
      {balance !== 0 && <p className="mb-4 rounded-xl bg-money-out-tint p-3 text-sm text-money-out">This book isn&apos;t at ₦0. Settle it first with Money in or Money out.</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="xl" className="rounded-xl" onClick={onClose}>Cancel</Button>
        <Button variant="money-out" size="xl" className="rounded-xl" disabled={pending || balance !== 0} onClick={() => start(async () => {
          const r = await archiveMember(member.id)
          if (!r.ok) return void toast.error(r.error)
          toast.success("Member removed")
          router.push("/team")
        })}>{pending && <Loader2 className="animate-spin" />} Remove</Button>
      </div>
    </Modal>
  )
}
