"use client"

import { useMemo, useRef, useState, useTransition } from "react"
import { Camera, Loader2, Minus, Paperclip, Plus, Split, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/pursa/modal"
import { Field, PSelect, inputClass } from "@/components/pursa/field"
import { recordEntry, recordSplit } from "@/app/(app)/actions"
import { createClient } from "@/lib/supabase/client"
import { formatNaira } from "@/components/pursa/money"
import { cn } from "@/lib/utils"

export type BookOption = { bookId: string; name: string }
type Dir = "in" | "out"

const toKobo = (v: string) => {
  const n = Number(String(v).replace(/[^\d.]/g, ""))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

/** Uploads a receipt photo to private storage and returns its path. */
export function useReceipt(teamId: string) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function pick(f: File | null) {
    if (f && f.size > 10 * 1024 * 1024) return void toast.error("That file is over 10 MB.")
    setFile(f)
    setPreview(f && f.type.startsWith("image/") ? URL.createObjectURL(f) : null)
  }
  async function upload(): Promise<string | null> {
    if (!file) return null
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase()
    const path = `${teamId}/${crypto.randomUUID()}.${ext}`
    const { error } = await createClient().storage.from("receipts").upload(path, file, { contentType: file.type })
    if (error) throw new Error("Couldn't upload the receipt.")
    return path
  }
  const ui = (
    <div>
      <input ref={inputRef} type="file" accept="image/*,application/pdf" className="hidden"
        onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border bg-surface-muted/50 p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="size-12 rounded-lg object-cover" /> : <Paperclip className="m-3 size-5 text-ink-muted" />}
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</p>
          <button type="button" onClick={() => { pick(null); if (inputRef.current) inputRef.current.value = "" }}
            className="grid size-8 place-items-center rounded-full hover:bg-muted" aria-label="Remove receipt"><X className="size-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong py-3 text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand">
          <Camera className="size-[18px]" /> Attach receipt <span className="font-normal">(optional)</span>
        </button>
      )}
    </div>
  )
  return { ui, upload, reset: () => pick(null) }
}

/** Money in / Money out buttons and the record dialog (single member or split). */
export function MoneyActions({ books, teamId, fixedBookId, compact }: {
  books: BookOption[]; teamId: string; fixedBookId?: string; compact?: boolean
}) {
  const [dir, setDir] = useState<Dir | null>(null)
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="money-in" size="xl" className={cn("rounded-xl shadow-sm", compact && "h-11")} onClick={() => setDir("in")}>
          <Plus strokeWidth={2.75} /> Money in
        </Button>
        <Button variant="money-out" size="xl" className={cn("rounded-xl shadow-sm", compact && "h-11")} onClick={() => setDir("out")}>
          <Minus strokeWidth={2.75} /> Money out
        </Button>
      </div>
      {dir && <RecordDialog dir={dir} onClose={() => setDir(null)} books={books} teamId={teamId} fixedBookId={fixedBookId} />}
    </>
  )
}

function RecordDialog({ dir, onClose, books, teamId, fixedBookId }: {
  dir: Dir; onClose: () => void; books: BookOption[]; teamId: string; fixedBookId?: string
}) {
  const [split, setSplit] = useState(false)
  const [bookId, setBookId] = useState(fixedBookId ?? "")
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [chosen, setChosen] = useState<string[]>([])
  const [mode, setMode] = useState<"equal" | "custom">("equal")
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [pending, start] = useTransition()
  const receipt = useReceipt(teamId)
  const fixed = fixedBookId ? books.find((b) => b.bookId === fixedBookId) : undefined
  const canSplit = !fixedBookId && books.length >= 2

  const total = toKobo(amount)
  const parts = useMemo(() => {
    if (!split) return []
    if (mode === "equal") {
      if (!chosen.length) return []
      const each = Math.floor(total / chosen.length)
      return chosen.map((id, i) => ({ bookId: id, amountKobo: i === 0 ? total - each * (chosen.length - 1) : each }))
    }
    return chosen.map((id) => ({ bookId: id, amountKobo: toKobo(custom[id] ?? "") }))
  }, [split, mode, chosen, custom, total])
  const allocated = parts.reduce((s, p) => s + p.amountKobo, 0)
  const remaining = total - allocated
  const splitBlocked = split && (chosen.length < 2 || total <= 0 || (mode === "custom" && remaining !== 0))

  function submit() {
    start(async () => {
      let receiptPath: string | null = null
      try { receiptPath = await receipt.upload() } catch (e) { return void toast.error((e as Error).message) }
      const fd = new FormData()
      fd.set("direction", dir)
      fd.set("note", note)
      if (receiptPath) fd.set("receiptPath", receiptPath)
      let r
      if (split) {
        fd.set("parts", JSON.stringify(parts))
        r = await recordSplit(fd)
      } else {
        fd.set("bookId", bookId)
        fd.set("amount", amount)
        r = await recordEntry(fd)
      }
      if (!r.ok) return void toast.error(r.error)
      toast.success(`${dir === "in" ? "Money in" : "Money out"} recorded${split ? ` for ${parts.length} members` : ""}`)
      onClose()
    })
  }

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={dir === "out" ? "Money out" : "Money in"}
      description={dir === "out" ? "Money you paid out from what you hold." : "Money you received and now hold for your team."}
      wide={split}
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
        {canSplit && (
          <div className="grid grid-cols-2 rounded-xl bg-surface-muted p-1 text-sm font-semibold">
            <button type="button" onClick={() => setSplit(false)} className={cn("rounded-lg py-2", !split ? "bg-card shadow-sm" : "text-ink-muted")}>One member</button>
            <button type="button" onClick={() => setSplit(true)} className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2", split ? "bg-card shadow-sm" : "text-ink-muted")}>
              <Split className="size-4" /> Split
            </button>
          </div>
        )}

        <Field label={split ? "Total amount" : "Amount"} htmlFor="amount">
          <div className="flex h-14 items-center overflow-hidden rounded-xl border border-input bg-surface focus-within:ring-3 focus-within:ring-ring/40 dark:bg-surface-muted/40">
            <span className="pl-4 text-xl font-semibold text-ink-muted">₦</span>
            <Input id="amount" inputMode="decimal" placeholder="0" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)}
              className="h-full rounded-none border-0 bg-transparent pl-1.5 font-heading text-[24px] font-bold shadow-none focus-visible:ring-0 dark:bg-transparent" />
          </div>
        </Field>

        {!split && (fixed ? (
          <p className="rounded-xl bg-surface-muted/60 px-4 py-3 text-sm">For <span className="font-semibold">{fixed.name}</span></p>
        ) : (
          <Field label="Whose book">
            <PSelect options={books.map((b) => ({ value: b.bookId, label: b.name }))} value={bookId || undefined} onValueChange={setBookId} placeholder="Choose a member" />
          </Field>
        ))}

        {split && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold">Split between</p>
              <div className="flex rounded-lg bg-surface-muted p-0.5 text-[12px] font-semibold">
                {(["equal", "custom"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1 capitalize", mode === m ? "bg-card shadow-sm" : "text-ink-muted")}>{m}</button>
                ))}
              </div>
            </div>
            <ul className="max-h-64 divide-y overflow-y-auto rounded-xl border">
              {books.map((b) => {
                const on = chosen.includes(b.bookId)
                const part = parts.find((p) => p.bookId === b.bookId)
                return (
                  <li key={b.bookId} className="flex items-center gap-3 px-3.5 py-2.5">
                    <Checkbox checked={on} onCheckedChange={(v) => setChosen((c) => (v ? [...c, b.bookId] : c.filter((x) => x !== b.bookId)))} />
                    <span className="min-w-0 flex-1 truncate text-[15px]">{b.name}</span>
                    {on && mode === "custom" ? (
                      <Input inputMode="decimal" placeholder="₦0" value={custom[b.bookId] ?? ""} onChange={(e) => setCustom((c) => ({ ...c, [b.bookId]: e.target.value }))}
                        className="h-9 w-28 rounded-lg text-right text-[15px]" />
                    ) : on ? (
                      <span className="tabular text-sm font-semibold">{formatNaira(part?.amountKobo ?? 0)}</span>
                    ) : null}
                  </li>
                )
              })}
            </ul>
            <p className={cn("text-[13px]", remaining === 0 || mode === "equal" ? "text-ink-muted" : "font-semibold text-money-out")}>
              {chosen.length} chosen · {mode === "custom"
                ? remaining === 0 ? "Fully allocated" : remaining > 0 ? `${formatNaira(remaining)} left to allocate` : `${formatNaira(-remaining)} over the total`
                : chosen.length ? `${formatNaira(Math.floor(total / chosen.length))} each` : "Choose at least two"}
            </p>
          </div>
        )}

        <Field label="Note" htmlFor="note">
          <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} className={inputClass}
            placeholder={dir === "out" ? "e.g. Upkeep for December" : "e.g. December bonus from company"} />
        </Field>

        {receipt.ui}

        <Button type="submit" size="xl" variant={dir === "out" ? "money-out" : "money-in"} className="w-full rounded-xl"
          disabled={pending || total <= 0 || (!split && !bookId) || splitBlocked}>
          {pending && <Loader2 className="animate-spin" />}
          {dir === "out" ? "Record money out" : "Record money in"}{total > 0 && ` · ${formatNaira(total)}`}
        </Button>
      </form>
    </Modal>
  )
}
