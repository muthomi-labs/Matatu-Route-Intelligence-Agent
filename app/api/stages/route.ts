import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createServerClient()
    const { data, error } = await supabase
      .from('stages')
      .select('id, name, aliases, lat, lng')
      .order('name')

    if (error) throw error

    return NextResponse.json(data || [], {
      headers: {
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch stages'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
