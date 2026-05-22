import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { runRoutingAgent } from '@/lib/agent'
import { runFallbackRouter } from '@/lib/fallbackRouter'
import { generateSessionId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const origin = body?.origin?.trim()
    const destination = body?.destination?.trim()

    if (!origin || !destination) {
      return NextResponse.json(
        { error: 'origin and destination are required' },
        { status: 400 }
      )
    }

    const cookieStore = cookies()
    let sessionId = cookieStore.get('matatu_session_id')?.value
    if (!sessionId) {
      sessionId = generateSessionId()
      cookieStore.set('matatu_session_id', sessionId, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      })
    }

    let result
    try {
      if (process.env.GEMINI_API_KEY) {
        result = await runRoutingAgent(origin, destination, sessionId)
      } else {
        result = await runFallbackRouter(origin, destination, sessionId)
      }
    } catch {
      result = await runFallbackRouter(origin, destination, sessionId)
    }

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Routing failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
