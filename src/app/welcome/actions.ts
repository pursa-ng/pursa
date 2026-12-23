"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function createTeam(_: unknown, formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const fullName = String(formData.get("fullName") ?? "").trim()
  const teamName = String(formData.get("teamName") ?? "").trim()
  if (fullName.length < 2) return { error: "Enter your full name." }
  if (teamName.length < 2) return { error: "Give your team a name." }

  const { error: pErr } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id)
  if (pErr) return { error: "Couldn't save your name. Try again." }

  const { error } = await supabase.from("teams").insert({ name: teamName, owner_id: user.id })
  if (error) return { error: "Couldn't create your team. Try again." }

  redirect("/")
}
