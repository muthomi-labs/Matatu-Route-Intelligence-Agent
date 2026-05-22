import { NextRequest, NextResponse } from 'next/server'
import { runRoutingAgent } from '@/lib/agent'
import { runFallbackRouter } from '@/lib/fallbackRouter'
import { parseRouteReport } from '@/lib/parser'
import { formatSmsReply } from '@/lib/smsFormatter'
import { sendSms } from '@/lib/sms'
import { createServerClient } from '@/lib/supabase'
import { isPeakHour } from '@/lib/utils'
import { getNairobiWeather } from '@/lib/weather'
import { getNairobiTimeParts } from '@/lib/utils'

const HELP_MESSAGE =
  'Matatu Agent. Commands:\nROUTE [from] TO [to]\nREPORT [describe route]\nFARE [route no] [amount]KES'

function extractPhone(body: Record<string, string>): string {
  return body.from || body.phoneNumber || body.sender || ''
}

function extractText(body: Record<string, string>): string {
  return body.text || body.message || ''
}

async function routeQuery(origin: string, destination: string, sessionId: string) {
  try {
    if (process.env.GEMINI_API_KEY) {
      return await runRoutingAgent(origin, destination, sessionId)
    }
  } catch {
    /* fallback */
  }
  return runFallbackRouter(origin, destination, sessionId)
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || ''
    let body: Record<string, string>

    if (contentType.includes('application/json')) {
      body = await request.json()
    } else {
      const form = await request.formData()
      body = Object.fromEntries(
        Array.from(form.entries()).map(([k, v]) => [k, String(v)])
      ) as Record<string, string>
    }

    const from = extractPhone(body)
    const text = extractText(body).trim()
    const upper = text.toUpperCase()

    if (!from || !text) {
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 })
    }

    const sessionId = `sms_${from.replace(/\D/g, '')}`
    const contributorId = `sms_${from.replace(/\D/g, '')}`

    let reply = HELP_MESSAGE

    if (upper.startsWith('ROUTE ')) {
      const match = text.match(/^ROUTE\s+(.+?)\s+TO\s+(.+)$/i)
      if (match) {
        const [, origin, destination] = match
        const result = await routeQuery(origin.trim(), destination.trim(), sessionId)
        reply = formatSmsReply(origin.trim(), destination.trim(), result)
      } else {
        reply = 'Format: ROUTE [from] TO [to]\nExample: ROUTE Kawangware TO Ruai'
      }
    } else if (upper.startsWith('REPORT ')) {
      const reportText = text.slice(7).trim()
      const parsed = await parseRouteReport(reportText)
      const supabase = createServerClient()

      await supabase.from('reports').insert({
        contributor_id: contributorId,
        raw_text: reportText,
        channel: 'sms',
        parsed_origin: parsed.origin,
        parsed_destination: parsed.destination,
        parsed_route_numbers: parsed.route_numbers,
        parsed_stages: parsed.stages,
        parsed_fare: parsed.fare,
        parsed_confidence: parsed.confidence,
        status: 'pending',
      })

      const { data: existingContrib } = await supabase
        .from('contributors')
        .select('reports_submitted')
        .eq('id', contributorId)
        .single()

      await supabase.from('contributors').upsert({
        id: contributorId,
        channel: 'sms',
        reports_submitted: (existingContrib?.reports_submitted || 0) + 1,
      })

      reply =
        'Asante! Report received. We will verify. Reply ROUTE [from] TO [to] for directions.'
    } else if (upper.startsWith('FARE ')) {
      const match = text.match(/^FARE\s+(\d+)\s+(\d+)\s*KES?$/i)
      if (match) {
        const [, routeNumber, amount] = match
        const supabase = createServerClient()
        const weather = await getNairobiWeather()
        const { timeString } = getNairobiTimeParts()

        await supabase.from('fare_feedback').insert({
          route_number: routeNumber,
          origin: 'SMS',
          destination: 'SMS',
          fare_paid: parseInt(amount, 10),
          time_of_day: timeString,
          was_raining: weather.isRaining,
          was_peak: isPeakHour(),
          contributor_id: contributorId,
        })

        reply = `Asante! Fare KES ${amount} for Route ${routeNumber} recorded.`
      } else {
        reply = 'Format: FARE [route no] [amount]KES\nExample: FARE 111 90KES'
      }
    }

    await sendSms(from, reply)

    return NextResponse.json({ success: true, reply })
  } catch (err) {
    console.error('SMS webhook error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'SMS processing failed' },
      { status: 500 }
    )
  }
}
