import { NextRequest, NextResponse } from 'next/server'
import { parseRouteReport } from '@/lib/parser'
import { createServerClient } from '@/lib/supabase'
import { generateContributorId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const text = body?.text?.trim()
    const channel = body?.channel || 'web'
    const contributorId = body?.contributorId || generateContributorId()

    if (!text) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 })
    }

    const parsed = await parseRouteReport(text)
    const supabase = createServerClient()

    const { data: report, error } = await supabase
      .from('reports')
      .insert({
        contributor_id: contributorId,
        raw_text: text,
        channel,
        parsed_origin: parsed.origin,
        parsed_destination: parsed.destination,
        parsed_route_numbers: parsed.route_numbers,
        parsed_stages: parsed.stages,
        parsed_fare: parsed.fare,
        parsed_confidence: parsed.confidence,
        status: 'pending',
      })
      .select()
      .single()

    if (error) throw error

    const { data: existing } = await supabase
      .from('contributors')
      .select('reports_submitted')
      .eq('id', contributorId)
      .single()

    await supabase.from('contributors').upsert({
      id: contributorId,
      channel,
      reports_submitted: (existing?.reports_submitted || 0) + 1,
    })

    return NextResponse.json({
      reportId: report.id,
      parsed,
      contributorId,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Report submission failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
