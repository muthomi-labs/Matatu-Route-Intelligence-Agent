import { runRoutingAgent } from './agent'
import { runFallbackRouter } from './fallbackRouter'
import type { AgentResult } from './agent'

export async function getRouteResult(
  origin: string,
  destination: string,
  sessionId: string
): Promise<AgentResult> {
  try {
    if (process.env.GEMINI_API_KEY) {
      return await runRoutingAgent(origin, destination, sessionId)
    }
  } catch {
    /* fallback */
  }
  return runFallbackRouter(origin, destination, sessionId)
}
