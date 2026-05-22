import { createServerClient, type Route } from './supabase'
import { calculateFare } from './fareEngine'
import type { AgentResult, RouteStep } from './agent'

/**
 * Deterministic fallback when Gemini is unavailable.
 * Finds direct routes or 1-transfer via major interchanges.
 */
export async function runFallbackRouter(
  origin: string,
  destination: string,
  sessionId: string
): Promise<AgentResult> {
  const supabase = createServerClient()
  const originLower = origin.toLowerCase()
  const destLower = destination.toLowerCase()

  const { data: routes } = await supabase.from('routes').select('*')
  const { data: stages } = await supabase.from('stages').select('*')

  const resolveStage = (input: string): string | null => {
    const q = input.toLowerCase()
    for (const s of stages || []) {
      if (s.name.toLowerCase() === q) return s.name
      if ((s.aliases || []).some((a: string) => a.toLowerCase() === q)) return s.name
      if (s.name.toLowerCase().includes(q) || q.includes(s.name.toLowerCase()))
        return s.name
    }
    return input
  }

  const originName = resolveStage(origin) || origin
  const destName = resolveStage(destination) || destination

  const direct = (routes || []).filter((r) => {
    const names = r.stage_names.map((n: string) => n.toLowerCase())
    const oi = names.findIndex(
      (n: string) => n.includes(originLower) || originLower.includes(n)
    )
    const di = names.findIndex(
      (n: string) => n.includes(destLower) || destLower.includes(n)
    )
    return oi >= 0 && di >= 0 && oi < di
  })

  const interchanges = ['CBD', 'GPO', 'Kencom', 'Westlands', 'Eastleigh', 'Muthurwa']

  const buildStep = async (
    route: Route,
    board: string,
    alight: string,
    stepNumber: number
  ): Promise<RouteStep> => {
    const fare = await calculateFare(route, board, alight)
    return {
      stepNumber,
      action: 'board',
      routeNumber: route.route_number,
      routeName: route.name || `Route ${route.route_number}`,
      boardingStage: board,
      alightingStage: alight,
      fareMin: fare.min,
      fareMax: fare.max,
      estimatedMinutes: route.frequency_peak_mins * 3,
      frequency: `Every ${route.frequency_peak_mins}-${route.frequency_offpeak_mins} mins`,
      boardingTip: `Board at ${board} stage — ask for ${route.route_number}`,
      surchargesApplied: fare.surchargesApplied,
    }
  }

  if (direct.length > 0) {
    const best = direct.sort(
      (a, b) => b.confidence_score - a.confidence_score
    )[0]
    const step = await buildStep(best, originName, destName, 1)
    const result: AgentResult = {
      steps: [step],
      transferPoints: [],
      totalFareMin: step.fareMin,
      totalFareMax: step.fareMax,
      totalEstimatedMinutes: step.estimatedMinutes,
      confidence:
        best.confidence_score >= 0.7
          ? 'high'
          : best.confidence_score >= 0.5
            ? 'medium'
            : 'low',
      confidenceReason: `Route ${best.route_number} from crowdsourced database`,
      weatherWarning: null,
      operatingHoursWarning: null,
      alternatives: [],
      reasoning: 'Direct matatu route found in database.',
    }

    const { data: inserted } = await supabase
      .from('queries')
      .insert({
        session_id: sessionId,
        origin,
        destination,
        result,
        fare_shown_min: result.totalFareMin,
        fare_shown_max: result.totalFareMax,
      })
      .select('id')
      .single()

    if (inserted?.id) result.queryId = inserted.id
    return result
  }

  for (const hub of interchanges) {
    const leg1 = (routes || []).filter((r) => {
      const names = r.stage_names.map((n: string) => n.toLowerCase())
      const oi = names.findIndex(
        (n: string) => n.includes(originLower) || originLower.includes(n)
      )
      const hi = names.findIndex((n: string) => n.includes(hub.toLowerCase()))
      return oi >= 0 && hi >= 0 && oi < hi
    })
    const leg2 = (routes || []).filter((r) => {
      const names = r.stage_names.map((n: string) => n.toLowerCase())
      const hi = names.findIndex((n: string) => n.includes(hub.toLowerCase()))
      const di = names.findIndex(
        (n: string) => n.includes(destLower) || destLower.includes(n)
      )
      return hi >= 0 && di >= 0 && hi < di
    })

    if (leg1.length && leg2.length) {
      const r1 = leg1.sort((a, b) => b.confidence_score - a.confidence_score)[0]
      const r2 = leg2.sort((a, b) => b.confidence_score - a.confidence_score)[0]
      const s1 = await buildStep(r1, originName, hub, 1)
      const s2 = await buildStep(r2, hub, destName, 2)
      const avgConf = (r1.confidence_score + r2.confidence_score) / 2
      const result: AgentResult = {
        steps: [s1, s2],
        transferPoints: [hub],
        totalFareMin: s1.fareMin + s2.fareMin,
        totalFareMax: s1.fareMax + s2.fareMax,
        totalEstimatedMinutes: s1.estimatedMinutes + s2.estimatedMinutes + 15,
        confidence: avgConf >= 0.7 ? 'high' : avgConf >= 0.5 ? 'medium' : 'low',
        confidenceReason: `Transfer at ${hub} via routes ${r1.route_number} and ${r2.route_number}`,
        weatherWarning: null,
        operatingHoursWarning: null,
        alternatives: [],
        reasoning: `No direct route. Transfer at ${hub}.`,
      }

      const { data: inserted } = await supabase
        .from('queries')
        .insert({
          session_id: sessionId,
          origin,
          destination,
          result,
          fare_shown_min: result.totalFareMin,
          fare_shown_max: result.totalFareMax,
        })
        .select('id')
        .single()

      if (inserted?.id) result.queryId = inserted.id
      return result
    }
  }

  throw new Error(
    `No route found from ${originName} to ${destName}. Try contributing route knowledge.`
  )
}
