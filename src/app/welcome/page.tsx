import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AuthShell } from "@/components/pursa/auth-shell"
import { WelcomeForm } from "./welcome-form"

export const metadata = { title: "Set up your team" }

export default async function WelcomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")
  const { data: existing } = await supabase.from("team_members").select("id").eq("user_id", user.id).limit(1)
  if (existing && existing.length) redirect("/")
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single()

  return (
    <AuthShell>
      <h1 className="mt-14 lg:mt-0 text-[28px] leading-tight font-bold">Welcome to Pursa</h1>
      <p className="mt-2 text-ink-muted">Set up your team in one step. You can add members right after.</p>
      <WelcomeForm defaultName={profile?.full_name ?? ""} />
    </AuthShell>
  )
}
