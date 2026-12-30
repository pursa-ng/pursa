"use client"

import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"

export function BookSearch({ defaultValue }: { defaultValue: string }) {
  const router = useRouter()
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-muted" />
      <Input
        type="search"
        defaultValue={defaultValue}
        placeholder="Search members"
        aria-label="Search members"
        className="h-11 rounded-xl bg-card pl-10 text-[16px]"
        onChange={(e) => router.replace(e.target.value ? `/books?q=${encodeURIComponent(e.target.value)}` : "/books")}
      />
    </div>
  )
}
