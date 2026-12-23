import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Lockup } from "@/components/pursa/logo"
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
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-10 pb-safe">
      <Lockup className="h-8 self-start dark:hidden" />
      <Lockup onDark className="hidden h-8 self-start dark:block" />
      <h1 className="mt-14 text-[28px] leading-tight font-bold">Welcome to Pursa</h1>
      <p className="mt-2 text-ink-muted">Two quick details and your team book is ready.</p>
      <WelcomeForm defaultName={profile?.full_name ?? ""} />
    </div>
  )
}
