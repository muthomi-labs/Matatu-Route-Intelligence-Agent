'use client'

import { FareFeedbackModal } from '@/components/FareFeedbackModal'
import { QueryFeedback } from '@/components/QueryFeedback'
import { useAuth } from '@/components/AuthProvider'
import type { AgentResult } from '@/lib/agent'

interface HomeClientActionsProps {
  result: AgentResult
  origin: string
  destination: string
}

export function HomeClientActions({
  result,
  origin,
  destination,
}: HomeClientActionsProps) {
  const { contributorId } = useAuth()

  return (
    <div className="space-y-4 border-t border-gray-200 pt-4">
      <QueryFeedback queryId={result.queryId} />
      <FareFeedbackModal
        result={result}
        origin={origin}
        destination={destination}
        contributorId={contributorId}
      />
    </div>
  )
}
