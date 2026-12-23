import { HideBalanceProvider } from "@/components/pursa/money"
import { BottomNav } from "@/components/pursa/bottom-nav"
import { Sidebar } from "@/components/pursa/sidebar"
import { requireTeam } from "@/lib/data"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, team, me, profile, isManager } = await requireTeam()
  let attention = 0
  if (isManager) {
    const [{ count }, { count: over }] = await Promise.all([
      supabase.from("entries").select("id", { count: "exact", head: true }).eq("team_id", team.id).eq("status", "pending"),
      supabase.from("book_balances").select("book_id", { count: "exact", head: true }).eq("team_id", team.id).lt("balance_kobo", 0),
    ])
    attention = (count ?? 0) + (over ?? 0)
  }
  return (
    <HideBalanceProvider>
      <Sidebar teamName={team.name} userName={profile?.full_name ?? me.display_name} attention={attention} />
      <div className="min-h-dvh lg:pl-64">
        <main className="mx-auto w-full max-w-md px-4 pt-4 pb-28 sm:max-w-2xl lg:max-w-5xl lg:px-10 lg:pt-10 lg:pb-12">{children}</main>
      </div>
      <BottomNav attention={attention} />
    </HideBalanceProvider>
  )
}
