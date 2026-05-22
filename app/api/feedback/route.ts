import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const queryId = body?.queryId
    const correct = body?.correct

    if (!queryId || typeof correct !== 'boolean') {
      return NextResponse.json(
        { error: 'queryId and correct (boolean) are required' },
        { status: 400 }
      )
    }

    const supabase = createServerClient()

    const { data: query } = await supabase
      .from('queries')
      .select('result')
      .eq('id', queryId)
      .single()

    await supabase
      .from('queries')
      .update({
        feedback_correct: correct,
        feedback_given_at: new Date().toISOString(),
      })
      .eq('id', queryId)

    if (!correct && query?.result) {
      const steps = (query.result as { steps?: { routeNumber: string }[] }).steps || []
      const routeNumbers = Array.from(new Set(steps.map((s) => s.routeNumber)))

      for (const routeNumber of routeNumbers) {
        const { data: routes } = await supabase
          .from('routes')
          .select('id, confidence_score')
          .eq('route_number', routeNumber)

        for (const route of routes || []) {
          await supabase
            .from('routes')
            .update({
              confidence_score: Math.max(0.1, route.confidence_score - 0.05),
            })
            .eq('id', route.id)
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Feedback failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
