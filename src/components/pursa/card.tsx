import Link from "next/link"
import { cn } from "@/lib/utils"

/** Section card with an optional title row. */
export function Panel({ title, action, href, actionLabel = "See all", children, className, flush }: {
  title?: string; action?: React.ReactNode; href?: string; actionLabel?: string; children: React.ReactNode; className?: string; flush?: boolean
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <h2 className="font-heading text-[16px] font-bold">{title}</h2>
          {href ? <Link href={href} className="text-[13px] font-semibold text-brand hover:underline">{actionLabel}</Link> : action}
        </div>
      )}
      <div className={cn(!flush && "px-5 pb-5", !title && !flush && "pt-5")}>{children}</div>
    </section>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 lg:mb-7">
      <div className="min-w-0">
        <h1 className="font-heading text-[26px] leading-tight font-bold lg:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand">{icon}</span>
      <p className="mt-3 font-heading text-[16px] font-bold">{title}</p>
      <p className="mt-1 max-w-xs text-[13px] text-ink-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
