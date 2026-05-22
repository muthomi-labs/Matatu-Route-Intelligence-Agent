import { NextResponse } from 'next/server'
import { getNairobiWeather } from '@/lib/weather'

export async function GET() {
  try {
    const weather = await getNairobiWeather()
    return NextResponse.json(weather, {
      headers: {
        'Cache-Control': 'public, max-age=900',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Weather fetch failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
