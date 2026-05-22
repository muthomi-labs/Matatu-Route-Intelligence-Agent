'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StageAutocomplete, type StageOption } from '@/components/StageAutocomplete'
import { Loader2 } from 'lucide-react'

interface RouteQueryFormProps {
  stages: StageOption[]
  initialOrigin?: string
  initialDestination?: string
}

export function RouteQueryForm({
  stages,
  initialOrigin = '',
  initialDestination = '',
}: RouteQueryFormProps) {
  const router = useRouter()
  const [origin, setOrigin] = useState(initialOrigin)
  const [destination, setDestination] = useState(initialDestination)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!origin.trim() || !destination.trim()) {
      setError('Please enter both origin and destination')
      return
    }
    setError(null)
    setLoading(true)
    const params = new URLSearchParams({
      origin: origin.trim(),
      destination: destination.trim(),
    })
    router.push(`/?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <StageAutocomplete
        id="origin"
        label="From"
        value={origin}
        onChange={setOrigin}
        stages={stages}
        placeholder="e.g. Kawangware"
      />
      <StageAutocomplete
        id="destination"
        label="To"
        value={destination}
        onChange={setDestination}
        stages={stages}
        placeholder="e.g. Ruai"
      />
      {error && <p className="text-sm text-confidence-low">{error}</p>}
      <Button
        type="submit"
        size="lg"
        className="w-full bg-matatu-yellow text-charcoal hover:bg-matatu-yellow-dark"
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Finding route…
          </>
        ) : (
          'Find Route'
        )}
      </Button>
    </form>
  )
}
