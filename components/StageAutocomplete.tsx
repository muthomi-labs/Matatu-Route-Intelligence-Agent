'use client'

import { useEffect, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface StageOption {
  id: string
  name: string
  aliases: string[]
  lat: number | null
  lng: number | null
}

interface StageAutocompleteProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  stages: StageOption[]
  placeholder?: string
}

export function StageAutocomplete({
  id,
  label,
  value,
  onChange,
  stages,
  placeholder = 'e.g. Kawangware',
}: StageAutocompleteProps) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const filtered = stages.filter((s) => {
    const q = value.toLowerCase()
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      (s.aliases || []).some((a) => a.toLowerCase().includes(q))
    )
  }).slice(0, 8)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const select = (name: string) => {
    onChange(name)
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="relative space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setHighlight(0)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || !filtered.length) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlight((h) => Math.min(h + 1, filtered.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlight((h) => Math.max(h - 1, 0))
          } else if (e.key === 'Enter' && filtered[highlight]) {
            e.preventDefault()
            select(filtered[highlight].name)
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
        placeholder={placeholder}
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <ul
          className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg"
          role="listbox"
        >
          {filtered.map((stage, i) => (
            <li
              key={stage.id}
              role="option"
              aria-selected={i === highlight}
              className={cn(
                'cursor-pointer px-4 py-2 text-base hover:bg-surface-secondary',
                i === highlight && 'bg-matatu-yellow/30'
              )}
              onMouseDown={() => select(stage.name)}
            >
              <span className="font-medium">{stage.name}</span>
              {stage.aliases?.length > 0 && (
                <span className="ml-2 text-sm text-gray-500">
                  {stage.aliases.slice(0, 2).join(', ')}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
