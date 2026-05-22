interface WeatherResult {
  isRaining: boolean
  precipitation: number
  weatherCode: number
  fetchedAt: string
}

let weatherCache: WeatherResult | null = null
let cacheExpiry: number = 0

export async function getNairobiWeather(): Promise<WeatherResult> {
  const now = Date.now()

  if (weatherCache && now < cacheExpiry) {
    return weatherCache
  }

  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-1.2921&longitude=36.8219&current=precipitation,weathercode,rain&timezone=Africa%2FNairobi&forecast_days=1',
      { next: { revalidate: 900 } }
    )

    if (!res.ok) throw new Error('Weather fetch failed')

    const data = await res.json()
    const current = data.current

    weatherCache = {
      isRaining: current.precipitation > 0.5 || current.rain > 0.3,
      precipitation: current.precipitation,
      weatherCode: current.weathercode,
      fetchedAt: new Date().toISOString(),
    }
    cacheExpiry = now + 15 * 60 * 1000

    return weatherCache
  } catch {
    return {
      isRaining: false,
      precipitation: 0,
      weatherCode: 0,
      fetchedAt: new Date().toISOString(),
    }
  }
}

export type { WeatherResult }
