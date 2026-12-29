import { PageHeader } from "@/components/pursa/card"
import { BookRow } from "@/components/pursa/book-row"
import { loadBooks, requireTeam } from "@/lib/data"
import { BookSearch } from "./book-search"

export const metadata = { title: "Books" }

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams
  const { supabase, team } = await requireTeam()
  const rows = (await loadBooks(supabase, team.id)).filter((r) => r.book)
  const shown = q ? rows.filter((r) => r.member.display_name.toLowerCase().includes(q.toLowerCase())) : rows

  return (
    <div className="space-y-4">
      <PageHeader title="Books" subtitle="Every member’s book and what you hold for them." />
      <BookSearch defaultValue={q} />
      {shown.length ? (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {shown.map((r) => <BookRow key={r.member.id} member={r.member} book={r.book} />)}
        </ul>
      ) : (
        <p className="rounded-2xl border bg-card p-5 text-center text-sm text-ink-muted">
          {q ? `No book matches “${q}”.` : "No books yet. Add members from the Team tab."}
        </p>
      )}
    </div>
  )
}
