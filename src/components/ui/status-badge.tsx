import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  // Server lifecycle
  draft:       { label: 'Draft',       className: 'bg-info/15 text-info border-info/20' },
  staging:     { label: 'Staging',     className: 'bg-warning/15 text-warning border-warning/20' },
  deployed:    { label: 'Deployed',    className: 'bg-success/15 text-success border-success/20' },
  error:       { label: 'Error',       className: 'bg-destructive/15 text-destructive border-destructive/20' },

  // Branch lifecycle
  active:      { label: 'Active',      className: 'bg-success/15 text-success border-success/20' },
  merged:      { label: 'Merged',      className: 'bg-muted text-muted-foreground border-border' },
  archived:    { label: 'Archived',    className: 'bg-warning/15 text-warning border-warning/20' },
  deleted:     { label: 'Deleted',     className: 'bg-destructive/15 text-destructive border-destructive/20' },

  // Deployment lifecycle
  pending:     { label: 'Pending',     className: 'bg-warning/15 text-warning border-warning/20' },
  deploying:   { label: 'Deploying',   className: 'bg-info/15 text-info border-info/20' },
  superseded:  { label: 'Superseded',  className: 'bg-muted text-muted-foreground border-border' },
  rolled_back: { label: 'Rolled Back', className: 'bg-warning/15 text-warning border-warning/20' },
  failed:      { label: 'Failed',      className: 'bg-destructive/15 text-destructive border-destructive/20' },

  // Connection / MCP health
  connected:      { label: 'Connected',    className: 'bg-success/15 text-success border-success/20' },
  disconnected:   { label: 'Disconnected', className: 'bg-muted text-muted-foreground border-border' },
  auth_failed:    { label: 'Auth Failed',  className: 'bg-warning/15 text-warning border-warning/20' },
  schema_missing: { label: 'No Schema',    className: 'bg-info/15 text-info border-info/20' },
}

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, className: '' }
  return (
    <Badge variant="outline" className={cn(cfg.className, className)}>
      {cfg.label}
    </Badge>
  )
}
