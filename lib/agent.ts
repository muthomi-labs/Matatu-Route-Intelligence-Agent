import { GoogleGenerativeAI } from '@google/generative-ai'
import { calculateFare } from './fareEngine'
import { getNairobiWeather } from './weather'
import { createServerClient } from './supabase'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const SYSTEM_PROMPT = `You are the Matatu Route Intelligence Agent for Nairobi, Kenya.

You help people navigate Nairobi's informal matatu (minibus) network. You have been given the current route database, current weather conditions, and current time context. You must use these to give accurate, honest routing advice.

ROUTING RULES:
1. Match origin and destination to known stage names — handle aliases, Swahili, Sheng, abbreviations
2. Find direct routes first. If none, find best 1-transfer journey via a major interchange (CBD, GPO, Kencom, Railways, Muthurwa, Westlands, Eastleigh)
3. Never suggest more than 2 transfers
4. Prefer routes with confidence_score above 0.7
5. If confidence is below 0.5, warn the user explicitly to verify at the stage
6. Use the pre-calculated fare ranges provided — do not invent your own fares
7. Factor in current time for operating hours — warn if a route may have stopped running
8. Always mention the boarding stage name clearly — "Board at Kawangware stage near the market"

NAIROBI ROUTING KNOWLEDGE:
- GPO, Kencom, Railways are all within 400m of each other in the CBD — treat as interchangeable transfer points
- "Town" always means Nairobi CBD
- Route 111 and Route 9 are the main routes serving Ruai from CBD
- Routes 23 and 46 both serve Kawangware to CBD
- Most routes originate or terminate at CBD
- Matatus often have route variants — a route may not serve every stage on every trip
- Never guarantee a specific matatu will be available — always say "board a matatu"
- Fares shown already include time-of-day and weather surcharges

RESPONSE FORMAT: Respond ONLY with valid JSON. No preamble, no explanation, no markdown. Raw JSON only.

{
  "steps": [
    {
      "stepNumber": 1,
      "action": "board",
      "routeNumber": "23",
      "routeName": "Kawangware - CBD",
      "boardingStage": "Kawangware",
      "alightingStage": "GPO",
      "fareMin": 70,
      "fareMax": 90,
      "estimatedMinutes": 40,
      "frequency": "Every 8-10 mins during peak",
      "boardingTip": "Board from Kawangware stage near the market, opposite the KCB branch",
      "surchargesApplied": ["Morning peak (06:30-09:00)"]
    }
  ],
  "transferPoints": ["GPO"],
  "totalFareMin": 150,
  "totalFareMax": 200,
  "totalEstimatedMinutes": 90,
  "confidence": "medium",
  "confidenceReason": "Route 111 last confirmed 3 days ago by 2 contributors",
  "weatherWarning": "Rain detected — expect higher fares and longer waits at stages",
  "operatingHoursWarning": null,
  "alternatives": [
    {
      "description": "Via Route 9 instead of 111 from CBD",
      "totalFareMin": 150,
      "totalFareMax": 190,
      "totalEstimatedMinutes": 95,
      "tradeoff": "Slightly longer but more frequent"
    }
  ],
  "reasoning": "No direct route found. Optimal path is via CBD transfer."
}`

export interface RouteStep {
  stepNumber: number
  action: string
  routeNumber: string
  routeName: string
  boardingStage: string
  alightingStage: string
  fareMin: number
  fareMax: number
  estimatedMinutes: number
  frequency: string
  boardingTip: string
  surchargesApplied: string[]
}

export interface RouteAlternative {
  description: string
  totalFareMin: number
  totalFareMax: number
  totalEstimatedMinutes: number
  tradeoff: string
}

export interface AgentResult {
  steps: RouteStep[]
  transferPoints: string[]
  totalFareMin: number
  totalFareMax: number
  totalEstimatedMinutes: number
  confidence: 'high' | 'medium' | 'low' | string
  confidenceReason: string
  weatherWarning: string | null
  operatingHoursWarning: string | null
  alternatives: RouteAlternative[]
  reasoning: string
  queryId?: string
}

export async function runRoutingAgent(
  origin: string,
  destination: string,
  sessionId: string
): Promise<AgentResult> {
  const supabase = createServerClient()
  const weather = await getNairobiWeather()

  const { data: routes } = await supabase
    .from('routes')
    .select('*')
    .order('confidence_score', { ascending: false })

  const { data: stages } = await supabase.from('stages').select('*')

  const routesWithFares = await Promise.all(
    (routes || []).map(async (route) => {
      const fare = await calculateFare(route, origin, destination)
      return { ...route, calculatedFare: fare }
    })
  )

  const nairobiNow = new Date().toLocaleString('en-US', {
    timeZone: 'Africa/Nairobi',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  const userMessage = `
CURRENT CONTEXT:
- Nairobi time: ${nairobiNow}
- Weather: ${weather.isRaining ? `RAINING (${weather.precipitation}mm)` : 'Dry'}
- Query: Get from "${origin}" to "${destination}"

AVAILABLE ROUTES (with pre-calculated fares for current conditions):
${JSON.stringify(routesWithFares, null, 2)}

KNOWN STAGES:
${JSON.stringify(
  stages?.map((s) => ({
    name: s.name,
    aliases: s.aliases,
    isInterchange: s.is_major_interchange,
  })),
  null,
  2
)}

Find the best route from ${origin} to ${destination} right now.`

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-pro',
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2048,
    },
  })

  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await model.generateContent([
        { text: SYSTEM_PROMPT },
        { text: userMessage },
      ])
      const text = result.response.text()
      const cleaned = text.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(cleaned) as AgentResult

      const { data: inserted } = await supabase
        .from('queries')
        .insert({
          session_id: sessionId,
          origin,
          destination,
          result: parsed,
          fare_shown_min: parsed.totalFareMin,
          fare_shown_max: parsed.totalFareMax,
          weather_was_raining: weather.isRaining,
          was_peak_hour:
            parsed.steps?.[0]?.surchargesApplied?.some((s: string) =>
              s.includes('peak')
            ) || false,
        })
        .select('id')
        .single()

      if (inserted?.id) {
        parsed.queryId = inserted.id
      }

      return parsed
    } catch (err) {
      lastError = err
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1000))
    }
  }

  throw lastError
}
