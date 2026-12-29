import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export type Role = "leader" | "subleader" | "member"

export type Member = {
  archived_at?: string | null
  id: string
  display_name: string
  phone: string | null
  role: Role
  parent_id: string | null
  user_id: string | null
  created_at: string
}

export type Book = {
  book_id: string
  member_id: string
  balance_kobo: number
  pending_kobo: number
  last_entry_at: string | null
}

export type Entry = {
  id: string
  book_id: string
  direction: "in" | "out"
  amount_kobo: number
  note: string | null
  status: "pending" | "approved" | "rejected"
  created_at: string
}

export type Team = {
  id: string
  name: string
  owner_id: string
  overdraft_reminder_day: number
  foreign_withdrawals: "allow" | "approve" | "block"
}

/** The signed-in person, their team and their place in it. Sends them to sign-in or team setup if needed. */
export async function requireTeam() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: me } = await supabase
    .from("team_members")
    .select("id, team_id, role, display_name")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle()
  if (!me) redirect("/welcome")

  const { data: team } = await supabase.from("teams").select("*").eq("id", me.team_id).single()
  const { data: profile } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).single()

  return {
    supabase,
    user,
    me: me as { id: string; team_id: string; role: Role; display_name: string },
    team: team as Team,
    profile: profile as { full_name: string | null; phone: string | null } | null,
    isManager: me.role === "leader" || me.role === "subleader",
  }
}

/** Members and their book balances, joined. */
export async function loadBooks(supabase: Awaited<ReturnType<typeof createClient>>, teamId: string) {
  const [{ data: members }, { data: books }] = await Promise.all([
    supabase.from("team_members").select("id, display_name, phone, role, parent_id, user_id, created_at, archived_at").eq("team_id", teamId).is("archived_at", null).order("created_at"),
    supabase.from("book_balances").select("book_id, member_id, balance_kobo, pending_kobo, last_entry_at").eq("team_id", teamId),
  ])
  const byMember = new Map((books ?? []).map((b) => [b.member_id, b as Book]))
  return (members ?? []).map((m) => ({
    member: m as Member,
    book: byMember.get(m.id) ?? null,
  }))
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("")
}

export function firstName(name: string | null | undefined) {
  return (name ?? "").trim().split(/\s+/)[0] || "there"
}

/** Every member under `rootId` (not including the root). */
export function descendants(members: Member[], rootId: string) {
  const out: Member[] = []
  const walk = (id: string) => members.filter((m) => m.parent_id === id).forEach((c) => { out.push(c); walk(c.id) })
  walk(rootId)
  return out
}

/** Naira string → kobo. */
export function parseKobo(raw: string) {
  const n = Number(String(raw ?? "").replace(/[^\d.]/g, ""))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
