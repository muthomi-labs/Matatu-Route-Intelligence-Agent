interface RouteStep {
  stepNumber: number
  routeNumber: string
  boardingStage: string
  alightingStage: string
  fareMin: number
  fareMax: number
  estimatedMinutes: number
}

interface AgentResult {
  steps: RouteStep[]
  totalFareMin: number
  totalFareMax: number
  totalEstimatedMinutes: number
  confidence: string
  weatherWarning?: string | null
}

export function formatSmsReply(
  origin: string,
  destination: string,
  result: AgentResult
): string {
  const shortOrigin = origin.length > 10 ? origin.substring(0, 10) : origin
  const shortDest = destination.length > 10 ? destination.substring(0, 10) : destination

  const header = `${shortOrigin}→${shortDest}:`

  const steps = result.steps
    .map(
      (step) =>
        `${step.stepNumber}. Panda ${step.routeNumber}→${step.alightingStage.substring(0, 8)} (KES${step.fareMin}-${step.fareMax},~${step.estimatedMinutes}min)`
    )
    .join('\n')

  const total = `Total:KES${result.totalFareMin}-${result.totalFareMax},~${result.totalEstimatedMinutes}min`
  const confidence = `Conf:${result.confidence.toUpperCase()}`
  const rain = result.weatherWarning ? '\nMVUA-bei zaidi' : ''
  const footer = 'Reply REPORT to fix errors'

  const fullMessage = [header, steps, total, confidence + rain, footer].join('\n')

  if (fullMessage.length <= 160) return fullMessage

  const shortSteps = result.steps
    .map(
      (step) =>
        `${step.stepNumber}.${step.routeNumber}→${step.alightingStage.substring(0, 6)}(${step.fareMin}-${step.fareMax}KES)`
    )
    .join(' ')

  return `${header}\n${shortSteps}\nTOTAL:${result.totalFareMin}-${result.totalFareMax}KES ~${result.totalEstimatedMinutes}min\n${confidence}`
}
