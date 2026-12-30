import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-5" aria-busy="true" aria-label="Loading">
      <div className="space-y-2 pt-1">
        <Skeleton className="h-8 w-52 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
            <Skeleton className="size-10 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-5 w-24 rounded-md" /><Skeleton className="h-3 w-32 rounded-md" /></div>
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="px-5 py-4"><Skeleton className="h-5 w-36 rounded-md" /></div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-t px-5 py-3.5">
            <Skeleton className="size-10 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-40 rounded-md" /><Skeleton className="h-3 w-24 rounded-md" /></div>
            <Skeleton className="h-4 w-20 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}
