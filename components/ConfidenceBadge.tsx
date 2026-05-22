import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface ConfidenceBadgeProps {
  confidence: string
  reason?: string
}

export function ConfidenceBadge({ confidence, reason }: ConfidenceBadgeProps) {
  const level = confidence.toLowerCase()

  const config = {
    high: {
      variant: 'high' as const,
      label: '✓ High confidence — confirmed recently by multiple users',
      className: 'bg-confidence-high/15 text-confidence-high border border-confidence-high/30',
    },
    medium: {
      variant: 'medium' as const,
      label: '~ Medium confidence — verify at stage',
      className: 'bg-confidence-medium/15 text-confidence-medium border border-confidence-medium/30',
    },
    low: {
      variant: 'low' as const,
      label: '⚠ Low confidence — ask at the stage before boarding',
      className: 'bg-confidence-low/15 text-confidence-low border border-confidence-low/30',
    },
  }

  const c =
    config[level as keyof typeof config] || config.medium

  return (
    <div className="space-y-1">
      <Badge variant={c.variant} className={cn('w-full justify-start px-3 py-2 text-sm', c.className)}>
        {c.label}
      </Badge>
      {reason && <p className="text-sm text-gray-600">{reason}</p>}
    </div>
  )
}
