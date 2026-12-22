import { HideBalanceProvider } from "@/components/pursa/money"
import { BottomNav } from "@/components/pursa/bottom-nav"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HideBalanceProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
        <BottomNav />
      </div>
    </HideBalanceProvider>
  )
}
