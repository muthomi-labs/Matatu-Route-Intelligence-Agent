import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfidenceBadge } from '@/components/ConfidenceBadge'
import type { AgentResult } from '@/lib/agent'

interface RouteResultProps {
  result: AgentResult
  origin: string
  destination: string
}

export function RouteResult({ result, origin, destination }: RouteResultProps) {
  return (
    <section className="space-y-4" aria-label={`Route from ${origin} to ${destination}`}>
      <div className="space-y-3">
        {result.steps.map((step) => (
          <Card key={step.stepNumber}>
            <CardHeader className="flex flex-row items-start gap-4 pb-2">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-matatu-yellow text-lg font-bold text-charcoal"
                aria-label={`Route ${step.routeNumber}`}
              >
                {step.routeNumber}
              </div>
              <div className="flex-1">
                <CardTitle className="text-base">
                  Board Route {step.routeNumber} at {step.boardingStage}
                </CardTitle>
                <p className="mt-1 text-sm text-gray-600">
                  Alight at {step.alightingStage}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="font-semibold">Fare:</span> KES {step.fareMin}–{step.fareMax}
              </p>
              <p>
                <span className="font-semibold">Time:</span> ~{step.estimatedMinutes} min ·{' '}
                {step.frequency}
              </p>
              {step.surchargesApplied?.length > 0 && (
                <p className="text-gray-500">{step.surchargesApplied.join(' · ')}</p>
              )}
              {step.boardingTip && (
                <p className="italic text-gray-600">{step.boardingTip}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-matatu-yellow/50 bg-matatu-yellow/10">
        <CardContent className="p-4">
          <p className="text-lg font-bold text-charcoal">
            Total: KES {result.totalFareMin}–{result.totalFareMax} · ~{result.totalEstimatedMinutes}{' '}
            min
          </p>
          {result.transferPoints?.length > 0 && (
            <p className="text-sm text-gray-600">
              Transfer at: {result.transferPoints.join(', ')}
            </p>
          )}
        </CardContent>
      </Card>

      <ConfidenceBadge confidence={result.confidence} reason={result.confidenceReason} />

      {result.weatherWarning && (
        <p className="rounded-lg border border-rain-blue/30 bg-rain-blue/10 px-4 py-3 text-sm text-charcoal">
          {result.weatherWarning}
        </p>
      )}

      {result.operatingHoursWarning && (
        <p className="rounded-lg border border-confidence-medium/30 bg-confidence-medium/10 px-4 py-3 text-sm">
          {result.operatingHoursWarning}
        </p>
      )}

      {result.alternatives?.length > 0 && (
        <details className="rounded-lg border border-gray-200 bg-surface-secondary p-4">
          <summary className="cursor-pointer font-medium text-charcoal">
            Alternative routes ({result.alternatives.length})
          </summary>
          <ul className="mt-3 space-y-2 text-sm">
            {result.alternatives.map((alt, i) => (
              <li key={i} className="border-t border-gray-200 pt-2 first:border-0 first:pt-0">
                <p className="font-medium">{alt.description}</p>
                <p className="text-gray-600">
                  KES {alt.totalFareMin}–{alt.totalFareMax} · ~{alt.totalEstimatedMinutes} min —{' '}
                  {alt.tradeoff}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {result.reasoning && (
        <p className="text-sm text-gray-500">{result.reasoning}</p>
      )}
    </section>
  )
}
