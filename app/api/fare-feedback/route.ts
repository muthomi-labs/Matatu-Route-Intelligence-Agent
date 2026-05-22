import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { getNairobiWeather } from '@/lib/weather'
import { isPeakHour, getNairobiTimeParts } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      queryId,
      routeNumber,
      origin,
      destination,
      farePaid,
      contributorId,
    } = body

    if (!routeNumber || !origin || !destination || !farePaid) {
      return NextResponse.json(
        { error: 'routeNumber, origin, destination, and farePaid are required' },
        { status: 400 }
      )
    }

    const supabase = createServerClient()
    const weather = await getNairobiWeather()
    const { timeString } = getNairobiTimeParts()

    let fareShownMin: number | null = null
    let fareShownMax: number | null = null
    let flagForReview = false

    if (queryId) {
      const { data: query } = await supabase
        .from('queries')
        .select('fare_shown_min, fare_shown_max, result')
        .eq('id', queryId)
        .single()

      fareShownMin = query?.fare_shown_min ?? null
      fareShownMax = query?.fare_shown_max ?? null

      if (fareShownMin && fareShownMax) {
        const midShown = (fareShownMin + fareShownMax) / 2
        const diff = Math.abs(farePaid - midShown) / midShown
        if (diff > 0.3) flagForReview = true
      }

      await supabase
        .from('queries')
        .update({
          feedback_fare_actual: farePaid,
          feedback_given_at: new Date().toISOString(),
        })
        .eq('id', queryId)
    }

    const { error } = await supabase.from('fare_feedback').insert({
      query_id: queryId || null,
      route_number: routeNumber,
      origin,
      destination,
      fare_paid: farePaid,
      time_of_day: timeString,
      was_raining: weather.isRaining,
      was_peak: isPeakHour(),
      contributor_id: contributorId || null,
    })

    if (error) throw error

    if (flagForReview) {
      await supabase.from('reports').insert({
        contributor_id: contributorId || 'system',
        raw_text: `Fare discrepancy: Route ${routeNumber} ${origin}→${destination}. Paid KES ${farePaid}, shown KES ${fareShownMin}-${fareShownMax}`,
        channel: 'fare_feedback',
        parsed_route_numbers: [routeNumber],
        parsed_stages: [origin, destination],
        parsed_fare: farePaid,
        parsed_confidence: 0.9,
        status: 'pending',
      })
    }

    return NextResponse.json({ success: true, flagForReview })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Fare feedback failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
