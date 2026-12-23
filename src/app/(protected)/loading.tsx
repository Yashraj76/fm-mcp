import { Skeleton } from '@/components/ui/skeleton'

// Shown immediately on navigation while the server renders the next page, so a
// sidebar click always gives feedback instead of leaving the old page frozen.
export default function Loading() {
  return (
    <div className="p-6 space-y-4" role="status" aria-label="Loading page">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    </div>
  )
}
