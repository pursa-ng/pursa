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
  if (!bookId) return { ok: false, error: "Choose whose book this is for." }
  if (amount <= 0) return { ok: false, error: "Enter an amount above ₦0." }

  const { data: book } = await supabase.from("books").select("team_id").eq("id", bookId).single()
  if (!book) return { ok: false, error: "That book wasn't found." }

  const { error } = await supabase
    .from("entries")
    .insert({ team_id: book.team_id, book_id: bookId, direction, amount_kobo: amount, note, status: "approved" })
  if (error) return { ok: false, error: "Couldn't record it. You may not have permission for this book." }
  refresh()
  return { ok: true }
}

export async function requestPayout(formData: FormData): Promise<Result> {
  const supabase = await createClient()
  const bookId = String(formData.get("bookId") ?? "")
  const amount = toKobo(formData.get("amount"))
  const note = String(formData.get("note") ?? "").trim() || null
  if (amount <= 0) return { ok: false, error: "Enter an amount above ₦0." }
  const { data: book } = await supabase.from("books").select("team_id").eq("id", bookId).single()
  if (!book) return { ok: false, error: "That book wasn't found." }
  const { error } = await supabase
    .from("entries")
    .insert({ team_id: book.team_id, book_id: bookId, direction: "out", amount_kobo: amount, note, status: "pending" })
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
