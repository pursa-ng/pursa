import Link from "next/link"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Money } from "@/components/pursa/money"
import { type Book, type Member } from "@/lib/data"
import { initials } from "@/lib/initials"
import { cn } from "@/lib/utils"

const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
export function when(iso: string | null) {
  if (!iso) return "No entries yet"
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000)
  if (days > -7) return ago.format(days, "day")
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
}

export function BookRow({ member, book }: { member: Member; book: Book | null }) {
  const bal = book?.balance_kobo ?? 0
  const sub = member.role === "subleader"
  const note = bal < 0 ? "Overdrawn" : member.role === "leader" ? "You · leader" : sub ? "Sub-leader" : when(book?.last_entry_at ?? null)
  return (
    <li>
      <Link href={book ? `/books/${book.book_id}` : "#"} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40">
        <Avatar className="size-10 rounded-xl after:rounded-xl">
          <AvatarFallback className={cn("rounded-xl text-[13px] font-bold", sub ? "bg-subleader-tint text-subleader" : "bg-surface-muted text-navy dark:text-sky")}>
            {initials(member.display_name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-[15px] font-semibold", sub && "text-subleader")}>{member.display_name}</p>
          <p className={cn("truncate text-[13px]", bal < 0 ? "text-money-out" : "text-ink-muted")}>{note}</p>
        </div>
        <Money kobo={bal} tone={bal < 0 ? "out" : "plain"} className="text-[15px] font-semibold" />
      </Link>
    </li>
  )
}
