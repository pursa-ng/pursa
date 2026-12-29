import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-56 rounded-xl" />
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Skeleton className="h-44 rounded-3xl" />
        <div className="hidden grid-cols-2 gap-4 lg:grid">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[84px] rounded-2xl" />)}
        </div>
      </div>
      <Skeleton className="h-12 rounded-xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}
