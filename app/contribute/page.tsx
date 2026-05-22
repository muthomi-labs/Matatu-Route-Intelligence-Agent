'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/components/AuthProvider'
import type { ParsedReport } from '@/lib/parser'

const PLACEHOLDERS = [
  'Panda 46 Kawangware utashuka Westlands uchukue 105 mpaka Roysambu',
  'Route 23 goes from Kawangware through Dagoretti to CBD, fare is 50 bob',
  '111 inaenda CBD hadi Ruai, bei 80-100 bob',
]

export default function ContributePage() {
  const { contributorId } = useAuth()
  const [text, setText] = useState('')
  const [channel, setChannel] = useState<'web' | 'sms'>('web')
  const [parsed, setParsed] = useState<ParsedReport | null>(null)
  const [reportId, setReportId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [placeholderIdx, setPlaceholderIdx] = useState(0)
  const [stats, setStats] = useState({ routesVerified: 0, contributorsThisMonth: 0 })

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
  }, [])

  const submit = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, channel, contributorId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setParsed(data.parsed)
      setReportId(data.reportId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed')
    } finally {
      setLoading(false)
    }
  }

  const confirm = () => {
    setConfirmed(true)
    setParsed(null)
    setText('')
  }

  if (confirmed) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-lg font-semibold text-confidence-high">
              Asante! Your route knowledge has been submitted for verification.
            </p>
            <Button className="mt-4" onClick={() => setConfirmed(false)}>
              Submit another
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (parsed) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8">
        <h1 className="mb-4 text-2xl font-bold">Confirm your report</h1>
        <Card className="mb-4">
          <CardContent className="space-y-2 p-4 text-sm">
            <p><strong>Routes:</strong> {parsed.route_numbers?.join(', ') || '—'}</p>
            <p><strong>Stages:</strong> {parsed.stages?.join(' → ') || '—'}</p>
            <p><strong>Origin:</strong> {parsed.origin || '—'}</p>
            <p><strong>Destination:</strong> {parsed.destination || '—'}</p>
            <p><strong>Fare:</strong> {parsed.fare ? `KES ${parsed.fare}` : '—'}</p>
            <p><strong>Language:</strong> {parsed.language_detected}</p>
            <p><strong>Confidence:</strong> {(parsed.confidence * 100).toFixed(0)}%</p>
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Button className="flex-1" onClick={confirm}>
            Confirm
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => setParsed(null)}>
            Edit
          </Button>
        </div>
        {reportId && (
          <p className="mt-2 text-xs text-gray-500">Report ID: {reportId}</p>
        )}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <Link href="/" className="text-sm text-gray-500 underline">
        ← Back
      </Link>
      <h1 className="mb-2 mt-4 text-2xl font-bold">Share your matatu knowledge</h1>
      <p className="mb-6 text-sm text-gray-600">
        Describe a route in English, Swahili, or Sheng — our AI will extract the details.
      </p>

      <div className="space-y-4">
        <div>
          <Label htmlFor="report">Describe a matatu route you know</Label>
          <Textarea
            id="report"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={PLACEHOLDERS[placeholderIdx]}
            className="mt-2 min-h-[140px]"
          />
        </div>

        <div>
          <Label>Channel</Label>
          <div className="mt-2 flex gap-3">
            <Button
              type="button"
              variant={channel === 'web' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChannel('web')}
            >
              Web
            </Button>
            <Button
              type="button"
              variant={channel === 'sms' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChannel('sms')}
            >
              SMS
            </Button>
          </div>
          {channel === 'sms' && (
            <p className="mt-2 text-sm text-gray-600">
              Text <strong>REPORT [your route description]</strong> to your Africa&apos;s Talking
              shortcode when SMS is configured.
            </p>
          )}
        </div>

        {error && <p className="text-sm text-confidence-low">{error}</p>}

        <Button onClick={submit} disabled={loading || !text.trim()} className="w-full" size="lg">
          {loading ? 'Parsing…' : 'Submit report'}
        </Button>
      </div>

      <p className="mt-8 text-center text-sm text-gray-500">
        {stats.routesVerified} routes verified · {stats.contributorsThisMonth} contributors this
        month
      </p>
    </main>
  )
}
