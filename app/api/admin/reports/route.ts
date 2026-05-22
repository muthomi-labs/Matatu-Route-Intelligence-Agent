import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@/lib/supabase'
import { mergeReportIntoRoute, rejectReport } from '@/lib/conflictResolver'
import { parseRouteReport } from '@/lib/parser'

function isAdminAuthenticated(): boolean {
  const cookieStore = cookies()
  return cookieStore.get('matatu_admin_auth')?.value === 'authenticated'
}

export async function GET(request: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const status = request.nextUrl.searchParams.get('status')
  const supabase = createServerClient()

  let query = supabase.from('reports').select('*').order('created_at', { ascending: false })

  if (status && status !== 'all') {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function PATCH(request: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { reportId, action, adminNote } = body

    if (!reportId || !action) {
      return NextResponse.json(
        { error: 'reportId and action required' },
        { status: 400 }
      )
    }

    if (action === 'verify') {
      await mergeReportIntoRoute(reportId)
      return NextResponse.json({ success: true, status: 'verified' })
    }

    if (action === 'reject') {
      await rejectReport(reportId, adminNote || 'Rejected by admin')
      return NextResponse.json({ success: true, status: 'rejected' })
    }

    if (action === 'reparse') {
      const supabase = createServerClient()
      const { data: report } = await supabase
        .from('reports')
        .select('raw_text')
        .eq('id', reportId)
        .single()

      if (!report) {
        return NextResponse.json({ error: 'Report not found' }, { status: 404 })
      }

      const parsed = await parseRouteReport(report.raw_text)
      await supabase
        .from('reports')
        .update({
          parsed_origin: parsed.origin,
          parsed_destination: parsed.destination,
          parsed_route_numbers: parsed.route_numbers,
          parsed_stages: parsed.stages,
          parsed_fare: parsed.fare,
          parsed_confidence: parsed.confidence,
        })
        .eq('id', reportId)

      return NextResponse.json({ success: true, parsed })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Admin action failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
