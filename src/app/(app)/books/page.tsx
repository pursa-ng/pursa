import Link from "next/link"
import { AlertTriangle, BookOpen, Wallet } from "lucide-react"
import { BookRow } from "@/components/pursa/book-row"
import { Money } from "@/components/pursa/money"
import { BooksArt } from "@/components/pursa/illustrations"
import { PageHeader, RichEmpty, Stat } from "@/components/pursa/card"
import { loadBooks, requireTeam } from "@/lib/data"
import { BookSearch } from "./book-search"

export const metadata = { title: "Books" }

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q = "", sort = "recent" } = await searchParams
  const { supabase, team } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const total = rows.reduce((s, r) => s + r.book!.balance_kobo, 0)
  const over = rows.filter((r) => r.book!.balance_kobo < 0).length
  let shown = q ? rows.filter((r) => r.member.display_name.toLowerCase().includes(q.toLowerCase())) : rows
  shown = [...shown].sort((a, b) =>
    sort === "name" ? a.member.display_name.localeCompare(b.member.display_name)
      : sort === "balance" ? b.book!.balance_kobo - a.book!.balance_kobo
        : (b.book!.last_entry_at ?? b.member.created_at).localeCompare(a.book!.last_entry_at ?? a.member.created_at))
  const sorts = [["recent", "Recent"], ["balance", "Highest balance"], ["name", "A–Z"]] as const

  if (rows.length <= 1) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Books" subtitle="Every member's book and what you hold for them." />
        <RichEmpty art={<BooksArt />} title="One book for every member"
          body="A book shows exactly what you hold for one person: every naira in, every naira out, and the balance. Members can sign in to see their own book, so there are no arguments about who is owed what."
          steps={[
            { title: "Add a member", body: "Their book is created straight away." },
            { title: "Record money", body: "Money in and Money out update their balance." },
            { title: "Share the statement", body: "Download a PDF statement any time." },
          ]}
          action={<Link href="/team?add=1" className="inline-flex h-12 items-center rounded-xl bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand/90">Add your first member</Link>} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Books" subtitle="Every member's book and what you hold for them." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={<Wallet className="size-5" />} label="Total you hold" value={<Money kobo={total} />} />
        <Stat icon={<BookOpen className="size-5" />} label="Books" value={rows.length} />
        <Stat icon={<AlertTriangle className="size-5" />} tone={over ? "out" : "plain"} label="Overdrawn" value={over} />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1"><BookSearch defaultValue={q} /></div>
        <div className="flex gap-1 rounded-xl bg-surface-muted p-1 text-[13px] font-semibold">
          {sorts.map(([k, label]) => (
            <Link key={k} href={`/books?sort=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={sort === k ? "rounded-lg bg-card px-3 py-1.5 shadow-sm" : "rounded-lg px-3 py-1.5 text-ink-muted hover:text-ink"}>{label}</Link>
          ))}
        </div>
      </div>
      {shown.length ? (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(11,22,48,0.04)]">
          {shown.map((r) => <BookRow key={r.member.id} member={r.member} book={r.book} />)}
        </ul>
      ) : (
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-ink-muted">No book matches “{q}”.</p>
      )}
    </div>
  )
}
