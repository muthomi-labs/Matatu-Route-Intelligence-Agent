import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@/lib/supabase'

function isAdminAuthenticated(): boolean {
  const cookieStore = cookies()
  return cookieStore.get('matatu_admin_auth')?.value === 'authenticated'
}

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('routes')
    .select('*')
    .order('route_number')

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
    const { routeId, base_fare_min, base_fare_max, stage_names } = body

    if (!routeId) {
      return NextResponse.json({ error: 'routeId required' }, { status: 400 })
    }

    const updates: Record<string, unknown> = {}
    if (base_fare_min != null) updates.base_fare_min = base_fare_min
    if (base_fare_max != null) updates.base_fare_max = base_fare_max
    if (stage_names != null) updates.stage_names = stage_names

    const supabase = createServerClient()
    const { data, error } = await supabase
      .from('routes')
      .update(updates)
      .eq('id', routeId)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Route update failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
