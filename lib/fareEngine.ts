import { getNairobiWeather } from './weather'

interface FareResult {
  min: number
  max: number
  isRaining: boolean
  isPeak: boolean
  isFridayEvening: boolean
  isEndOfMonth: boolean
  surchargesApplied: string[]
}

interface RouteBase {
  route_number: string
  base_fare_min: number
  base_fare_max: number
  peak_multiplier: number
  rain_multiplier: number
  stage_names: string[]
}

export async function calculateFare(
  route: RouteBase,
  originStage: string,
  destinationStage: string,
  requestTime?: Date
): Promise<FareResult> {
  const now = requestTime || new Date()
  const nairobiTime = new Date(
    now.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' })
  )
  const hours = nairobiTime.getHours()
  const minutes = nairobiTime.getMinutes()
  const dayOfWeek = nairobiTime.getDay()
  const dayOfMonth = nairobiTime.getDate()
  const daysInMonth = new Date(
    nairobiTime.getFullYear(),
    nairobiTime.getMonth() + 1,
    0
  ).getDate()

  const surchargesApplied: string[] = []

  const stageList = route.stage_names
  const originIdx = stageList.findIndex((s) =>
    s.toLowerCase().includes(originStage.toLowerCase())
  )
  const destIdx = stageList.findIndex((s) =>
    s.toLowerCase().includes(destinationStage.toLowerCase())
  )
  const stagesCount = Math.abs(
    (destIdx === -1 ? stageList.length - 1 : destIdx) -
      (originIdx === -1 ? 0 : originIdx)
  )

  let distanceMultiplier = 1.0
  if (stagesCount <= 2) distanceMultiplier = 0.7
  else if (stagesCount <= 4) distanceMultiplier = 1.0
  else if (stagesCount <= 6) distanceMultiplier = 1.3
  else distanceMultiplier = 1.6

  const timeInMins = hours * 60 + minutes
  const morningPeakStart = 6 * 60 + 30
  const morningPeakEnd = 9 * 60
  const eveningPeakStart = 17 * 60
  const eveningPeakEnd = 20 * 60
  const fridayEveningStart = 16 * 60 + 30

  const isMorningPeak =
    timeInMins >= morningPeakStart && timeInMins <= morningPeakEnd
  const isEveningPeak =
    timeInMins >= eveningPeakStart && timeInMins <= eveningPeakEnd
  const isFridayEvening =
    dayOfWeek === 5 &&
    timeInMins >= fridayEveningStart &&
    timeInMins <= eveningPeakEnd + 60
  const isPeak = isMorningPeak || isEveningPeak || isFridayEvening

  if (isMorningPeak) surchargesApplied.push('Morning peak (06:30–09:00)')
  if (isEveningPeak) surchargesApplied.push('Evening peak (17:00–20:00)')
  if (isFridayEvening) surchargesApplied.push('Friday evening surge')

  const isEndOfMonth = dayOfMonth >= daysInMonth - 2
  if (isEndOfMonth) surchargesApplied.push('End of month surge')

  const weather = await getNairobiWeather()
  const isRaining = weather.isRaining
  if (isRaining)
    surchargesApplied.push(`Rain surcharge (${weather.precipitation}mm)`)

  let fareMultiplier = 1.0
  fareMultiplier *= distanceMultiplier
  if (isPeak) fareMultiplier *= route.peak_multiplier
  if (isFridayEvening) fareMultiplier *= 1.1
  if (isRaining) fareMultiplier *= route.rain_multiplier
  if (isEndOfMonth) fareMultiplier *= 1.2

  const rawMin = route.base_fare_min * fareMultiplier
  const rawMax = route.base_fare_max * fareMultiplier

  const roundTo5 = (n: number) => Math.ceil(n / 5) * 5

  return {
    min: roundTo5(rawMin),
    max: roundTo5(rawMax) + 20,
    isRaining,
    isPeak,
    isFridayEvening,
    isEndOfMonth,
    surchargesApplied,
  }
}

export async function getCalibrationMultiplier(
  routeNumber: string,
  supabase: ReturnType<typeof import('./supabase').createServerClient>
): Promise<number> {
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString()

  const { data } = await supabase
    .from('fare_feedback')
    .select('fare_paid, was_peak, was_raining')
    .eq('route_number', routeNumber)
    .eq('was_peak', false)
    .eq('was_raining', false)
    .gte('created_at', thirtyDaysAgo)
    .order('created_at', { ascending: false })
    .limit(50)

  if (!data || data.length < 5) return 1.0

  const avgActual =
    data.reduce((sum: number, r: { fare_paid: number }) => sum + r.fare_paid, 0) /
    data.length
  return avgActual
}

export type { FareResult, RouteBase }
