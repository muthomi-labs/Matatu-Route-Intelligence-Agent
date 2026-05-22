import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateSessionId(): string {
  return `sess_${crypto.randomUUID()}`
}

export function generateContributorId(): string {
  return `contrib_${crypto.randomUUID()}`
}

export function truncateId(id: string, length = 12): string {
  if (id.length <= length) return id
  return `${id.slice(0, length)}…`
}

export function normalizeStageQuery(query: string): string {
  return query.trim().toLowerCase()
}

export function matchStageName(
  input: string,
  stages: { name: string; aliases: string[] }[]
): string | null {
  const q = normalizeStageQuery(input)
  for (const stage of stages) {
    if (stage.name.toLowerCase() === q) return stage.name
    for (const alias of stage.aliases || []) {
      if (alias.toLowerCase() === q) return stage.name
    }
    if (stage.name.toLowerCase().includes(q) || q.includes(stage.name.toLowerCase())) {
      return stage.name
    }
  }
  return null
}

export function getNairobiTimeParts(date: Date = new Date()) {
  const nairobiTime = new Date(
    date.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' })
  )
  return {
    hours: nairobiTime.getHours(),
    minutes: nairobiTime.getMinutes(),
    dayOfWeek: nairobiTime.getDay(),
    dayOfMonth: nairobiTime.getDate(),
    daysInMonth: new Date(
      nairobiTime.getFullYear(),
      nairobiTime.getMonth() + 1,
      0
    ).getDate(),
    timeString: nairobiTime.toTimeString().slice(0, 8),
  }
}

export function isPeakHour(date: Date = new Date()): boolean {
  const { hours, minutes, dayOfWeek } = getNairobiTimeParts(date)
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

  return isMorningPeak || isEveningPeak || isFridayEvening
}
