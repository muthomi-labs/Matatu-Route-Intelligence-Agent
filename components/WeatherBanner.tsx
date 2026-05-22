import { Badge } from '@/components/ui/badge'

interface WeatherBannerProps {
  isRaining: boolean
  precipitation?: number
}

export function WeatherBanner({ isRaining, precipitation }: WeatherBannerProps) {
  if (!isRaining) return null

  return (
    <div className="rounded-lg border border-rain-blue/30 bg-rain-blue/10 px-4 py-3">
      <Badge variant="rain" className="mb-1">
        Rain in Nairobi
      </Badge>
      <p className="text-sm text-charcoal">
        Rain detected{precipitation ? ` (${precipitation}mm)` : ''} — expect higher fares and
        longer waits at stages.
      </p>
    </div>
  )
}
