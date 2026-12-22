"use client"

import Link from "next/link"
import { AlertTriangle, Bell, CalendarClock, ChevronRight, Eye, EyeOff, Hourglass, ReceiptText, Search } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Mark } from "@/components/pursa/logo"
import { Money, useHideBalance } from "@/components/pursa/money"
import { MoneyButtons } from "@/components/pursa/money-buttons"
import { sample, type AttentionRow } from "@/lib/sample"
import { cn } from "@/lib/utils"

/*
  Phone Home, in the order agreed for the live build:
  Holding card → Money in / Money out → Needs attention → Recent books → receipt drop box.
*/
export default function HomePage() {
  const { hidden, toggle } = useHideBalance()

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Mark className="h-5 dark:hidden" />
          <Mark onDark className="hidden h-5 dark:block" />
          <p className="text-[15px] font-semibold">Hi, {sample.leaderFirstName}</p>
        </div>
        <Button variant="ghost" size="icon-lg" aria-label="Notifications">
          <Bell className="size-5" />
        </Button>
      </header>

      <section className="fold rounded-2xl bg-navy p-5 text-white">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <p className="text-sm text-white/75">Holding for your team</p>
            <button
              type="button"
              onClick={toggle}
              aria-pressed={hidden}
              aria-label={hidden ? "Show balances" : "Hide balances"}
              className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              {hidden ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
            </button>
          </div>
          <p className="mt-2 font-heading text-[34px] leading-none font-bold">
            <Money kobo={sample.holding} />
          </p>
          <p className="mt-3 text-[13px] text-white/75">
            Held for {sample.bookCount} books · <span className="text-sky">{sample.growth}</span>
          </p>
        </div>
      </section>

      <MoneyButtons />

      <section>
        <SectionHead title="Needs attention" href="/attention" />
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {sample.attention.map((a) => (
            <AttentionItem key={a.id} item={a} />
          ))}
        </ul>
      </section>

      <section>
        <SectionHead
          title="Recent books"
          action={
            <Button variant="ghost" size="icon" aria-label="Search books">
              <Search className="size-[18px]" />
            </Button>
          }
        />
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {sample.recent.map((b) => (
            <li key={b.id}>
              <Link href={`/books/${b.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                <Avatar className="size-10">
                  <AvatarFallback
                    className={cn(
                      "text-[13px] font-semibold",
                      b.role === "subleader" ? "bg-subleader-tint text-subleader" : "bg-surface-muted text-navy dark:text-sky"
                    )}
                  >
                    {b.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-[15px] font-semibold", b.role === "subleader" && "text-subleader")}>
                    {b.name}
                  </p>
                  <p className={cn("truncate text-[13px]", b.balance < 0 ? "text-money-out" : "text-ink-muted")}>
                    {b.note}
                  </p>
                </div>
                <Money kobo={b.balance} tone={b.balance < 0 ? "out" : "plain"} className="text-[15px] font-semibold" />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/books" className="mt-3 block text-center text-sm font-semibold text-brand">
          View all books
        </Link>
      </section>

      <section className="rounded-xl border-2 border-dashed border-border-strong bg-card p-5 text-center">
        <ReceiptText className="mx-auto size-7 text-brand" />
        <p className="mt-2 font-semibold">Drop a receipt</p>
        <p className="mt-1 text-[13px] text-ink-muted">
          Send a bank receipt and Pursa reads the amount and the member for you.
        </p>
        <Button variant="outline" className="mt-4 h-10 px-4">
          Upload receipt
        </Button>
      </section>
    </div>
  )
}

function SectionHead({ title, href, action }: { title: string; href?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h2 className="text-[17px] font-bold">{title}</h2>
      {href ? (
        <Link href={href} className="text-sm font-semibold text-brand">
          See all
        </Link>
      ) : (
        action
      )}
    </div>
  )
}

function AttentionItem({ item }: { item: AttentionRow }) {
  const icon =
    item.kind === "approval" ? (
      <Hourglass className="size-[18px]" />
    ) : item.kind === "overdrawn" ? (
      <AlertTriangle className="size-[18px]" />
    ) : (
      <CalendarClock className="size-[18px]" />
    )
  return (
    <li>
      <Link href="/attention" className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full",
            item.kind === "overdrawn" ? "bg-money-out-tint text-money-out" : "bg-pending-tint text-pending"
          )}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{item.title}</p>
          <p className="truncate text-[13px] text-ink-muted">{item.detail}</p>
        </div>
        <Money kobo={item.amount} tone={item.kind === "overdrawn" ? "out" : "plain"} className="text-[14px] font-semibold" />
        <ChevronRight className="size-4 text-ink-muted" />
      </Link>
    </li>
  )
}
