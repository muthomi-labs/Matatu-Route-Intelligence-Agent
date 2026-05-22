'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AgentResult } from '@/lib/agent'

interface FareFeedbackModalProps {
  result: AgentResult
  origin: string
  destination: string
  contributorId: string
}

export function FareFeedbackModal({
  result,
  origin,
  destination,
  contributorId,
}: FareFeedbackModalProps) {
  const [open, setOpen] = useState(false)
  const [fares, setFares] = useState<Record<number, string>>(
    Object.fromEntries(result.steps.map((s) => [s.stepNumber, '']))
  )
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    setSubmitting(true)
    try {
      for (const step of result.steps) {
        const amount = parseInt(fares[step.stepNumber] || '0', 10)
        if (!amount || amount <= 0) continue

        await fetch('/api/fare-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queryId: result.queryId,
            routeNumber: step.routeNumber,
            origin: step.boardingStage || origin,
            destination: step.alightingStage || destination,
            farePaid: amount,
            contributorId,
          }),
        })
      }
      setDone(true)
      setTimeout(() => {
        setOpen(false)
        setDone(false)
      }, 2000)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          Report actual fare paid
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>How much did you actually pay?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          This helps improve fare accuracy for everyone.
        </p>
        {result.steps.map((step) => (
          <div key={step.stepNumber} className="space-y-2">
            <Label htmlFor={`fare-${step.stepNumber}`}>
              Route {step.routeNumber}: {step.boardingStage} → {step.alightingStage}
            </Label>
            <Input
              id={`fare-${step.stepNumber}`}
              type="number"
              min={1}
              placeholder="KES amount"
              value={fares[step.stepNumber] || ''}
              onChange={(e) =>
                setFares((prev) => ({
                  ...prev,
                  [step.stepNumber]: e.target.value,
                }))
              }
            />
          </div>
        ))}
        {done ? (
          <p className="text-sm font-medium text-confidence-high">Asante! Fare recorded.</p>
        ) : (
          <Button onClick={submit} disabled={submitting} className="w-full">
            {submitting ? 'Submitting…' : 'Submit fare feedback'}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
