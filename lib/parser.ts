import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const PARSER_SYSTEM_PROMPT = `You are a transit data parser for Nairobi's matatu network. Extract structured route information from text in any language: English, Swahili, Sheng, or mixed code-switching.

SHENG AND SWAHILI TRANSIT VOCABULARY:
- "panda" = board/get on a matatu
- "shuka" = alight/get off
- "stage" = bus stop or terminus
- "ma3" or "mat" or "matatu" = the minibus
- "hadi" or "mpaka" = to/until/as far as
- "kutoka" or "toka" or "from" = from
- "chukua" = take (as in take a matatu)
- "badilisha" or "transfer" = change matatu
- "kaa" = wait/stay
- "direct" = no transfer needed
- "bei" or "fare" = price

EXTRACT:
- route_numbers: array of route numbers (look for standalone numbers like "23", "111", "route 46")
- stages: ordered array of stage names mentioned
- origin: starting stage if identifiable
- destination: ending stage if identifiable
- fare: fare in KES if mentioned (integers only)
- has_transfer: true if a transfer is described
- transfer_point: stage name where transfer happens
- confidence: your extraction confidence 0.0–1.0
- language_detected: 'english', 'swahili', 'sheng', or 'mixed'

RESPOND ONLY WITH VALID JSON. No explanation, no markdown, raw JSON only.

{
  "route_numbers": ["23", "111"],
  "stages": ["Kawangware", "GPO", "Ruai"],
  "origin": "Kawangware",
  "destination": "Ruai",
  "fare": 130,
  "has_transfer": true,
  "transfer_point": "GPO",
  "confidence": 0.85,
  "language_detected": "mixed"
}`

export interface ParsedReport {
  route_numbers: string[]
  stages: string[]
  origin: string | null
  destination: string | null
  fare: number | null
  has_transfer: boolean
  transfer_point: string | null
  confidence: number
  language_detected: string
}

export async function parseRouteReport(text: string): Promise<ParsedReport> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-pro',
    generationConfig: { temperature: 0.0, maxOutputTokens: 512 },
  })

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await model.generateContent([
        { text: PARSER_SYSTEM_PROMPT },
        { text: `Parse this matatu route report:\n\n"${text}"` },
      ])
      const raw = result.response.text().replace(/```json|```/g, '').trim()
      return JSON.parse(raw) as ParsedReport
    } catch {
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1000))
    }
  }

  throw new Error('NLP parsing failed after 3 attempts')
}
