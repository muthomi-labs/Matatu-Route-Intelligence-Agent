import { cookies } from 'next/headers'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { createServerClient } from '@/lib/supabase'
import { getNairobiWeather } from '@/lib/weather'
import { getRouteResult } from '@/lib/routing'
import { generateSessionId } from '@/lib/utils'
import { WeatherBanner } from '@/components/WeatherBanner'
import { RouteQueryForm } from '@/components/RouteQueryForm'
import { RouteResult } from '@/components/RouteResult'
import { HomeClientActions } from '@/components/HomeClientActions'

const RouteMap = dynamic(() => import('@/components/RouteMap').then((m) => m.RouteMap), {
  ssr: false,
  loading: () => (
    <div className="h-64 animate-pulse rounded-lg bg-surface-secondary md:h-80" />
  ),
})

interface PageProps {
  searchParams: { origin?: string; destination?: string; error?: string }
}

export default async function HomePage({ searchParams }: PageProps) {
  const supabase = createServerClient()
  const { data: stages } = await supabase
    .from('stages')
    .select('id, name, aliases, lat, lng')
    .order('name')

  const stageOptions = (stages || []).map((s) => ({
    id: s.id,
    name: s.name,
    aliases: s.aliases || [],
    lat: s.lat,
    lng: s.lng,
  }))

  const weather = await getNairobiWeather()
  const origin = searchParams.origin?.trim()
  const destination = searchParams.destination?.trim()

  let result = null
  let routeError: string | null = searchParams.error || null

  if (origin && destination) {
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

    try {
      result = await getRouteResult(origin, destination, sessionId)
    } catch (err) {
      routeError = err instanceof Error ? err.message : 'Could not find a route'
    }
  }

  const mapStageNames = result
    ? [
        ...Array.from(
          new Set(result.steps.flatMap((s) => [s.boardingStage, s.alightingStage]))
        ),
      ]
    : []

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 pb-12 pt-6 md:max-w-2xl md:px-8">
      <header className="mb-6 space-y-2">
        <h1 className="text-3xl font-bold text-charcoal">Matatu Agent</h1>
        <p className="text-base text-gray-600">Navigate Nairobi&apos;s matatu network</p>
        <nav className="flex gap-4 text-sm">
          <Link href="/contribute" className="text-charcoal underline">
            Contribute
          </Link>
          <Link href="/admin" className="text-gray-500 underline">
            Admin
          </Link>
        </nav>
      </header>

      <div className="space-y-6">
        <WeatherBanner isRaining={weather.isRaining} precipitation={weather.precipitation} />

        <RouteQueryForm
          stages={stageOptions}
          initialOrigin={origin || ''}
          initialDestination={destination || ''}
        />

        {routeError && (
          <p className="rounded-lg border border-confidence-low/30 bg-confidence-low/10 px-4 py-3 text-sm text-confidence-low">
            {routeError}
          </p>
        )}

        {result && origin && destination && (
          <div className="space-y-6">
            <RouteResult result={result} origin={origin} destination={destination} />
            <HomeClientActions
              result={result}
              origin={origin}
              destination={destination}
            />
            <RouteMap stageNames={mapStageNames} stages={stageOptions} />
          </div>
        )}
      </div>
    </main>
  )
}
