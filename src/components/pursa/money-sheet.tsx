"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { Camera, Loader2, Minus, Paperclip, Plus, ReceiptText, Sparkles, Split, X } from "lucide-react"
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

export type ReadReceipt = {
  amount_naira: number | null; type: "credit" | "debit" | null; date: string | null
  sender_name: string | null; recipient_name: string | null; bank: string | null
  reference: string | null; narration: string | null; is_receipt: boolean
}

/** Shrinks big photos to a sharp ~1600px JPEG so uploads and reading are quick on mobile data. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.size < 600_000) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const c = document.createElement("canvas")
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b ?? file), "image/jpeg", 0.85))
  } catch { return file }
}

/**
 * Receipt attach: uploads as soon as a file is picked (private storage), then optionally reads it
 * and hands the details to `onRead`.
 */
export function useReceipt(teamId: string, opts: { read?: boolean; onRead?: (r: ReadReceipt) => void } = {}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [path, setPath] = useState<string | null>(null)
  const [state, setState] = useState<"idle" | "uploading" | "reading" | "read" | "unread" | "error">("idle")
  const inputRef = useRef<HTMLInputElement>(null)

  async function pick(f: File | null) {
    setPath(null)
    setFile(f)
    setPreview(f && f.type.startsWith("image/") ? URL.createObjectURL(f) : null)
    if (!f) return setState("idle")
    if (f.size > 10 * 1024 * 1024) { toast.error("That file is over 10 MB."); return pick(null) }
    setState("uploading")
    const supabase = createClient()
    const body = await compress(f)
    const isPdf = f.type === "application/pdf"
    const p = `${teamId}/${crypto.randomUUID()}.${isPdf ? "pdf" : body === f ? (f.name.split(".").pop() || "jpg").toLowerCase() : "jpg"}`
    const { error } = await supabase.storage.from("receipts").upload(p, body, { contentType: isPdf ? "application/pdf" : body.type || f.type })
    if (error) { setState("error"); return void toast.error("Couldn't upload the receipt. Try again.") }
    setPath(p)
    if (!opts.read) return setState("idle")
    setState("reading")
    const { data, error: fnErr } = await supabase.functions.invoke("read-receipt", { body: { path: p } })
    const r = (data as { receipt?: ReadReceipt } | null)?.receipt
    if (fnErr || !r) return setState("unread")
    if (!r.is_receipt) { setState("unread"); return void toast.message("That doesn't look like a receipt. It's still attached.") }
    setState("read")
    opts.onRead?.(r)
  }
  async function upload(): Promise<string | null> {
    if (!file) return null
    if (path) return path
    if (state === "uploading" || state === "reading") throw new Error("The receipt is still uploading. Give it a second.")
    throw new Error("The receipt didn't upload. Remove it and try again.")
  }
  const open = () => inputRef.current?.click()
  const status = {
    uploading: "Uploading…", reading: "Reading the receipt…", read: "Read. Check the details below.",
    unread: "Attached. Fill in the details yourself.", error: "Upload failed", idle: "Attached",
  }[state]
  const ui = (
    <div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden"
        onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border bg-surface-muted/50 p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="size-12 rounded-lg object-cover" /> : <Paperclip className="m-3 size-5 text-ink-muted" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className={cn("flex items-center gap-1.5 text-[12px]", state === "read" ? "text-money-in" : state === "error" ? "text-money-out" : "text-ink-muted")}>
              {(state === "uploading" || state === "reading") && <Loader2 className="size-3 animate-spin" />}
              {state === "read" && <Sparkles className="size-3" />}{status}
            </p>
          </div>
          <button type="button" onClick={() => { pick(null); if (inputRef.current) inputRef.current.value = "" }}
            className="grid size-8 place-items-center rounded-full hover:bg-muted" aria-label="Remove receipt"><X className="size-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={open}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong py-3 text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand">
          <Camera className="size-[18px]" /> {opts.read ? "Add a receipt and Pursa fills this in" : "Attach receipt"} <span className="font-normal">(optional)</span>
        </button>
      )}
    </div>
  )
  return { ui, upload, open, busy: state === "uploading" || state === "reading", reset: () => pick(null) }
}

/** Best member match for a name printed on a receipt. */
function matchMember(books: BookOption[], ...names: (string | null)[]) {
  const words = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 2)
  let best: { id: string; score: number } | null = null
  for (const n of names) {
    if (!n) continue
    const target = new Set(words(n))
    for (const b of books) {
      const score = words(b.name.replace(" (you)", "")).filter((w) => target.has(w)).length
      if (score > 0 && (!best || score > best.score)) best = { id: b.bookId, score }
    }
  }
  return best?.id
}

/** Money in / Money out buttons and the record dialog (single member or split). */
export function MoneyActions({ books, teamId, fixedBookId, compact, receiptShortcut }: {
  books: BookOption[]; teamId: string; fixedBookId?: string; compact?: boolean; receiptShortcut?: boolean
}) {
  const [dir, setDir] = useState<Dir | null>(null)
  const [autoPick, setAutoPick] = useState(false)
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
      {receiptShortcut && (
        <button type="button" onClick={() => { setAutoPick(true); setDir("in") }}
          className="mt-3 flex w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-colors hover:border-brand">
          <span className="grid size-9 place-items-center rounded-lg bg-brand/10 text-brand"><ReceiptText className="size-[18px]" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold">Record from a receipt</span>
            <span className="block truncate text-[12px] text-ink-muted">Upload a bank receipt and Pursa fills in the amount and member</span>
          </span>
          <Sparkles className="size-4 text-brand" />
        </button>
      )}
      {dir && <RecordDialog dir={dir} autoPick={autoPick} onClose={() => { setDir(null); setAutoPick(false) }} books={books} teamId={teamId} fixedBookId={fixedBookId} />}
    </>
  )
}

function RecordDialog({ dir, onClose, books, teamId, fixedBookId, autoPick }: {
  dir: Dir; onClose: () => void; books: BookOption[]; teamId: string; fixedBookId?: string; autoPick?: boolean
}) {
  const [split, setSplit] = useState(false)
  const [bookId, setBookId] = useState(fixedBookId ?? "")
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [chosen, setChosen] = useState<string[]>([])
  const [mode, setMode] = useState<"equal" | "custom">("equal")
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [pending, start] = useTransition()
  const receipt = useReceipt(teamId, {
    read: true,
    onRead: (r) => {
      if (r.amount_naira && r.amount_naira > 0) setAmount(String(r.amount_naira))
      const who = dir === "in" ? r.sender_name : r.recipient_name
      const bits = [who && (dir === "in" ? `From ${who}` : `To ${who}`), r.bank, r.narration, r.reference && `Ref ${r.reference}`].filter(Boolean)
      if (bits.length) setNote((n) => n || bits.join(" · ").slice(0, 140))
      if (!fixedBookId && !split) {
        const m = matchMember(books, r.sender_name, r.recipient_name, r.narration)
        if (m) setBookId(m)
      }
      toast.success("Receipt read. Check the details before recording.")
    },
  })
  useEffect(() => { if (autoPick) { const t = setTimeout(receipt.open, 250); return () => clearTimeout(t) } }, [autoPick]) // eslint-disable-line react-hooks/exhaustive-deps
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
          disabled={pending || receipt.busy || total <= 0 || (!split && !bookId) || splitBlocked}>
          {pending && <Loader2 className="animate-spin" />}
          {dir === "out" ? "Record money out" : "Record money in"}{total > 0 && ` · ${formatNaira(total)}`}
        </Button>
      </form>
    </Modal>
  )
}
