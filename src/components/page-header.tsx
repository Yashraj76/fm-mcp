import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PageHeaderProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** Rendered next to the title, e.g. a StatusBadge. */
  badge?: React.ReactNode
  /** Buttons and selectors, right-aligned on wide screens. */
  actions?: React.ReactNode
  back?: { label: string; href?: string; onClick?: () => void }
}

/** The one page heading used by every console screen. */
export function PageHeader({ title, description, badge, actions, back }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {back &&
          (back.href ? (
            <Button variant="ghost" size="icon" aria-label={back.label} asChild>
              <Link href={back.href} onClick={back.onClick}>
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" size="icon" aria-label={back.label} onClick={back.onClick}>
              <ArrowLeft className="size-4" />
            </Button>
          ))}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
