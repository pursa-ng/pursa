import { Lockup } from "@/components/pursa/logo"

/** Sign-in and setup screens: full-width on phones, navy brand panel beside the form on desktop. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="fold relative hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Lockup onDark className="relative z-10 h-9 self-start" />
        <div className="relative z-10 max-w-md">
          <p className="font-heading text-[40px] leading-[1.1] font-bold">Every naira you hold for your team, accounted for.</p>
          <p className="mt-4 text-[17px] text-white/75">Record money in and out, approve payouts and show each member their own book.</p>
        </div>
        <p className="relative z-10 text-sm text-white/60">Pursa never holds your money. It keeps the record.</p>
      </aside>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-10 pb-safe lg:justify-center lg:pt-0">
        <div className="lg:hidden">
          <Lockup className="h-8 dark:hidden" />
          <Lockup onDark className="hidden h-8 dark:block" />
        </div>
        {children}
      </div>
    </div>
  )
}
