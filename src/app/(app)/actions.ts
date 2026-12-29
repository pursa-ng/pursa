"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

type Result = { ok: true } | { ok: false; error: string }

function toKobo(raw: FormDataEntryValue | null) {
  const n = Number(String(raw ?? "").replace(/[^\d.]/g, ""))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

function refresh() {
  revalidatePath("/", "layout")
}

export async function recordEntry(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const bookId = String(formData.get("bookId") ?? "")
  const direction = formData.get("direction") === "out" ? "out" : "in"
  const amount = toKobo(formData.get("amount"))
  const note = String(formData.get("note") ?? "").trim() || null
  const receipt = String(formData.get("receiptPath") ?? "") || null
  if (!bookId) return { ok: false, error: "Choose whose book this is for." }
  if (amount <= 0) return { ok: false, error: "Enter an amount above ₦0." }

  const { data: book } = await supabase.from("books").select("team_id").eq("id", bookId).single()
  if (!book) return { ok: false, error: "That book wasn't found." }

  const { error } = await supabase
    .from("entries")
    .insert({ team_id: book.team_id, book_id: bookId, direction, amount_kobo: amount, note, status: "approved", receipt_path: receipt })
  if (error) return { ok: false, error: "Couldn't record it. You may not have permission for this book." }
  refresh()
  return { ok: true }
}

export async function requestPayout(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const bookId = String(formData.get("bookId") ?? "")
  const amount = toKobo(formData.get("amount"))
  const note = String(formData.get("note") ?? "").trim() || null
  const receipt = String(formData.get("receiptPath") ?? "") || null
  if (amount <= 0) return { ok: false, error: "Enter an amount above ₦0." }
  const { data: book } = await supabase.from("books").select("team_id").eq("id", bookId).single()
  if (!book) return { ok: false, error: "That book wasn't found." }
  const { error } = await supabase
    .from("entries")
    .insert({ team_id: book.team_id, book_id: bookId, direction: "out", amount_kobo: amount, note, status: "pending", receipt_path: receipt })
  if (error) return { ok: false, error: "Couldn't send the request." }
  refresh()
  return { ok: true }
}

export async function decideEntry(entryId: string, decision: "approved" | "rejected"): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.from("entries").update({ status: decision }).eq("id", entryId).eq("status", "pending")
  if (error) return { ok: false, error: "Couldn't update that request." }
  refresh()
  return { ok: true }
}

export async function addMember(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const teamId = String(formData.get("teamId") ?? "")
  const name = String(formData.get("name") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim() || null
  const role = formData.get("role") === "subleader" ? "subleader" : "member"
  const parentId = String(formData.get("parentId") ?? "") || null
  if (name.length < 2) return { ok: false, error: "Enter the member's name." }
  const { error } = await supabase
    .from("team_members")
    .insert({ team_id: teamId, display_name: name, phone, role, parent_id: parentId })
  if (error) return { ok: false, error: "Couldn't add that member." }
  refresh()
  return { ok: true }
}

export async function updateSettings(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Sign in again." }
  const teamId = String(formData.get("teamId") ?? "")
  const fullName = String(formData.get("fullName") ?? "").trim()
  const teamName = String(formData.get("teamName") ?? "").trim()
  const day = Number(formData.get("overdraftDay"))
  const fx = String(formData.get("foreignWithdrawals") ?? "approve")

  if (fullName) {
    await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id)
    await supabase.from("team_members").update({ display_name: fullName }).eq("user_id", user.id).eq("team_id", teamId)
  }
  const patch: Record<string, unknown> = {}
  if (teamName) patch.name = teamName
  if (day >= 0 && day <= 6) patch.overdraft_reminder_day = day
  if (["allow", "approve", "block"].includes(fx)) patch.foreign_withdrawals = fx
  if (Object.keys(patch).length) {
    const { error } = await supabase.from("teams").update(patch).eq("id", teamId)
    if (error) return { ok: false, error: "Only the team owner can change team settings." }
  }
  refresh()
  return { ok: true }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

export async function addMonthlyItem(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const teamId = String(formData.get("teamId") ?? "")
  const name = String(formData.get("name") ?? "").trim()
  const amount = toKobo(formData.get("amount"))
  const dueDay = Number(formData.get("dueDay"))
  if (name.length < 2) return { ok: false, error: "Give the item a name, e.g. Upkeep." }
  if (amount <= 0) return { ok: false, error: "Enter an amount above ₦0." }
  if (!(dueDay >= 1 && dueDay <= 28)) return { ok: false, error: "Pick a due day between 1 and 28." }
  const { error } = await supabase.from("monthly_items").insert({ team_id: teamId, name, amount_kobo: amount, due_day: dueDay })
  if (error) return { ok: false, error: "Couldn't add the item." }
  refresh()
  return { ok: true }
}

export async function stopMonthlyItem(itemId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.from("monthly_items").update({ active: false }).eq("id", itemId)
  if (error) return { ok: false, error: "Couldn't stop the item." }
  refresh()
  return { ok: true }
}

/** Marks a member's monthly charge paid by recording Money out from their book. */
export async function payCharge(chargeId: string): Promise<Result> {
  const supabase = await createClient()
  const { data: c } = await supabase
    .from("monthly_charges")
    .select("id, team_id, member_id, amount_kobo, period, status, monthly_items(name)")
    .eq("id", chargeId).single()
  if (!c) return { ok: false, error: "That charge wasn't found." }
  if (c.status === "paid") return { ok: true }
  const { data: book } = await supabase.from("books").select("id").eq("member_id", c.member_id).single()
  if (!book) return { ok: false, error: "This member has no book." }
  const itemName = (c.monthly_items as unknown as { name: string } | null)?.name ?? "Monthly item"
  const month = new Date(c.period).toLocaleDateString("en-NG", { month: "long" })
  const { data: entry, error } = await supabase
    .from("entries")
    .insert({ team_id: c.team_id, book_id: book.id, direction: "out", amount_kobo: c.amount_kobo, note: `${itemName} · ${month}`, status: "approved" })
    .select("id").single()
  if (error || !entry) return { ok: false, error: "Couldn't record the payment." }
  await supabase.from("monthly_charges").update({ status: "paid", entry_id: entry.id }).eq("id", chargeId)
  refresh()
  return { ok: true }
}

export async function recordBankCheck(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const teamId = String(formData.get("teamId") ?? "")
  const bank = toKobo(formData.get("bank"))
  const books = Number(formData.get("booksTotal"))
  const note = String(formData.get("note") ?? "").trim() || null
  if (!String(formData.get("bank") ?? "").trim()) return { ok: false, error: "Enter what your bank app shows." }
  const { error } = await supabase.from("bank_checks").insert({ team_id: teamId, bank_balance_kobo: bank, books_total_kobo: books, note })
  if (error) return { ok: false, error: "Couldn't save the check." }
  refresh()
  return { ok: true }
}

/** One Money in or Money out split across several books. `parts` is JSON: [{ bookId, amountKobo }]. */
export async function recordSplit(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const direction = formData.get("direction") === "out" ? "out" : "in"
  const note = String(formData.get("note") ?? "").trim() || null
  const receipt = String(formData.get("receiptPath") ?? "") || null
  let parts: { bookId: string; amountKobo: number }[] = []
  try { parts = JSON.parse(String(formData.get("parts") ?? "[]")) } catch { return { ok: false, error: "Something went wrong with the split." } }
  parts = parts.filter((p) => p.bookId && p.amountKobo > 0)
  if (parts.length < 2) return { ok: false, error: "Choose at least two members with amounts above ₦0." }

  const { data: books } = await supabase.from("books").select("id, team_id").in("id", parts.map((p) => p.bookId))
  if (!books || books.length !== parts.length) return { ok: false, error: "Some of those books weren't found." }
  const team = new Map(books.map((b) => [b.id, b.team_id]))
  const { error } = await supabase.from("entries").insert(
    parts.map((p) => ({ team_id: team.get(p.bookId), book_id: p.bookId, direction, amount_kobo: p.amountKobo, note, status: "approved", receipt_path: receipt }))
  )
  if (error) return { ok: false, error: "Couldn't record the split. You may not manage one of these books." }
  refresh()
  return { ok: true }
}

export async function updateMember(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const id = String(formData.get("memberId") ?? "")
  const name = String(formData.get("name") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim() || null
  const role = String(formData.get("role") ?? "")
  const parentId = String(formData.get("parentId") ?? "") || null
  if (name.length < 2) return { ok: false, error: "Enter the member's name." }
  if (parentId === id) return { ok: false, error: "A member can't be under themselves." }
  const patch: Record<string, unknown> = { display_name: name, phone }
  if (role === "member" || role === "subleader") patch.role = role
  if (parentId) patch.parent_id = parentId
  const { error } = await supabase.from("team_members").update(patch).eq("id", id)
  if (error) return { ok: false, error: "Couldn't save. You can only edit members in your branch." }
  refresh()
  return { ok: true }
}

export async function archiveMember(memberId: string): Promise<Result> {
  const supabase = await createClient()
  const { data: book } = await supabase.from("book_balances").select("balance_kobo, pending_kobo").eq("member_id", memberId).maybeSingle()
  if (book && (book.balance_kobo !== 0 || book.pending_kobo !== 0))
    return { ok: false, error: "Settle this book to ₦0 and clear waiting requests before removing the member." }
  const { count } = await supabase.from("team_members").select("id", { count: "exact", head: true }).eq("parent_id", memberId).is("archived_at", null)
  if (count) return { ok: false, error: "Move the people under this member first." }
  const { error } = await supabase.from("team_members").update({ archived_at: new Date().toISOString() }).eq("id", memberId)
  if (error) return { ok: false, error: "Couldn't remove this member." }
  refresh()
  return { ok: true }
}
