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

/** A full empty state: illustration, what the page is for, how it works, and the first action. */
export function RichEmpty({ art, title, body, steps, action, children }: {
  art: React.ReactNode; title: string; body: string; steps?: { title: string; body: string }[]; action?: React.ReactNode; children?: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-3xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
      <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_260px] md:gap-10 md:p-10">
        <div className="order-2 md:order-1">
          <h2 className="font-heading text-[22px] leading-tight font-bold sm:text-[24px]">{title}</h2>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">{body}</p>
          {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
        </div>
        <div className="order-1 flex justify-center md:order-2">{art}</div>
      </div>
      {steps && (
        <ol className="grid border-t bg-surface-muted/30 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3 border-b p-5 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-bold text-white">{i + 1}</span>
              <div>
                <p className="text-[14px] font-semibold">{s.title}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-ink-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {children}
    </section>
  )
}

/** Small summary figure at the top of a page. */
export function Stat({ label, value, tone = "plain", icon }: { label: string; value: React.ReactNode; tone?: "plain" | "in" | "out" | "pending"; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
      {icon && (
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl",
          tone === "in" && "bg-money-in-tint text-money-in", tone === "out" && "bg-money-out-tint text-money-out",
          tone === "pending" && "bg-pending-tint text-pending", tone === "plain" && "bg-brand/10 text-brand")}>{icon}</span>
      )}
      <div className="min-w-0">
        <p className="truncate font-heading text-[20px] leading-tight font-bold">{value}</p>
        <p className="truncate text-[12px] text-ink-muted">{label}</p>
      </div>
    </div>
  )
}
