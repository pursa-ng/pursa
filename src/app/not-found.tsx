import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Mark } from "@/components/pursa/logo"

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm text-center">
        <Mark className="mx-auto h-10 dark:hidden" />
        <Mark onDark className="mx-auto hidden h-10 dark:block" />
        <p className="mt-6 font-heading text-[56px] leading-none font-bold text-navy dark:text-sky">404</p>
        <h1 className="mt-3 font-heading text-[22px] font-bold">This page isn&apos;t here</h1>
        <p className="mt-2 text-ink-muted">The link may be old, or the book may belong to another branch.</p>
        <Link href="/" className={buttonVariants({ size: "xl", className: "mt-6 rounded-xl px-6" })}>Back to Home</Link>
      </div>
    </div>
  )
}
