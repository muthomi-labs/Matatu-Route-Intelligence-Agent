'use client'

import { useEffect, useRef } from 'react'
import type { StageOption } from './StageAutocomplete'

interface RouteMapProps {
  stageNames: string[]
  stages: StageOption[]
}

export function RouteMap({ stageNames, stages }: RouteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<{ remove: () => void } | null>(null)

  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined') return

    const routeStages = stageNames
      .map((name) => stages.find((s) => s.name === name))
      .filter((s): s is StageOption => !!s && s.lat != null && s.lng != null)

    if (!routeStages.length) return

    let cancelled = false

    const init = async () => {
      const L = (await import('leaflet')).default

      if (cancelled || !mapRef.current) return

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }

      const center = routeStages[0]
      const map = L.map(mapRef.current).setView([center.lat!, center.lng!], 12)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      const coords: [number, number][] = []

      routeStages.forEach((stage) => {
        const marker = L.marker([stage.lat!, stage.lng!]).addTo(map)
        marker.bindPopup(`<strong>${stage.name}</strong>`)
        coords.push([stage.lat!, stage.lng!])
      })

      if (coords.length > 1) {
        L.polyline(coords, { color: '#FFD600', weight: 4, opacity: 0.9 }).addTo(map)
        map.fitBounds(L.latLngBounds(coords), { padding: [30, 30] })
      }

      mapInstanceRef.current = map
    }

    init()

    return () => {
      cancelled = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [stageNames, stages])

  const hasCoords = stageNames.some((name) => {
    const s = stages.find((st) => st.name === name)
    return s?.lat != null && s?.lng != null
  })

  if (!hasCoords) return null

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-charcoal">Route map</h3>
      <div
        ref={mapRef}
        className="h-64 w-full rounded-lg border border-gray-200 md:h-80"
        aria-label="Map showing route stages"
      />
    </div>
  )
}
