import { HideBalanceProvider } from "@/components/pursa/money"
import { BottomNav } from "@/components/pursa/bottom-nav"
import { requireTeam } from "@/lib/data"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireTeam()
  return (
    <HideBalanceProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
        <BottomNav />
      </div>
    </HideBalanceProvider>
  )
}
