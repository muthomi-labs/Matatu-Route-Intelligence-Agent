'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface QueryFeedbackProps {
  queryId?: string
}

export function QueryFeedback({ queryId }: QueryFeedbackProps) {
  const [submitted, setSubmitted] = useState<boolean | null>(null)

  if (!queryId) return null

  const sendFeedback = async (correct: boolean) => {
    await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queryId, correct }),
    })
    setSubmitted(correct)
  }

  if (submitted !== null) {
    return (
      <p className="text-sm text-gray-600">
        {submitted ? 'Thanks for confirming!' : 'Thanks — we\'ll improve this route.'}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <p className="font-medium text-charcoal">Was this route correct?</p>
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => sendFeedback(true)} className="flex-1">
          Yes
        </Button>
        <Button variant="outline" onClick={() => sendFeedback(false)} className="flex-1">
          No
        </Button>
      </div>
    </div>
  )
}
