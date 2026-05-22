'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { truncateId } from '@/lib/utils'
import type { Report, Route } from '@/lib/supabase'

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false)
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [routes, setRoutes] = useState<Route[]>([])
  const [statusFilter, setStatusFilter] = useState('pending')
  const [editingRoute, setEditingRoute] = useState<Route | null>(null)
  const [editFares, setEditFares] = useState({ min: 0, max: 0, stages: '' })

  const login = async () => {
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      setAuthenticated(true)
      setAuthError(null)
    } else {
      setAuthError('Invalid password')
    }
  }

  const loadReports = async () => {
    const res = await fetch(`/api/admin/reports?status=${statusFilter}`)
    if (res.ok) setReports(await res.json())
  }

  const loadRoutes = async () => {
    const res = await fetch('/api/admin/routes')
    if (res.ok) setRoutes(await res.json())
  }

  useEffect(() => {
    fetch('/api/admin/reports?status=pending')
      .then((r) => {
        if (r.status === 401) {
          setAuthenticated(false)
        } else if (r.ok) {
          setAuthenticated(true)
          return r.json()
        }
      })
      .then((data) => data && setReports(data))
      .finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    if (authenticated) {
      void loadReports()
      void loadRoutes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, statusFilter])

  const reportAction = async (
    reportId: string,
    action: 'verify' | 'reject' | 'reparse',
    adminNote?: string
  ) => {
    await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId, action, adminNote }),
    })
    loadReports()
    if (action === 'verify') loadRoutes()
  }

  const saveRoute = async () => {
    if (!editingRoute) return
    await fetch('/api/admin/routes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routeId: editingRoute.id,
        base_fare_min: editFares.min,
        base_fare_max: editFares.max,
        stage_names: editFares.stages.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    })
    setEditingRoute(null)
    loadRoutes()
  }

  const confidenceColor = (score: number) => {
    if (score < 0.5) return 'bg-confidence-low'
    if (score < 0.7) return 'bg-confidence-medium'
    return 'bg-confidence-high'
  }

  if (checking) {
    return <main className="p-8 text-center">Loading…</main>
  }

  if (!authenticated) {
    return (
      <main className="mx-auto max-w-sm px-4 py-16">
        <h1 className="mb-6 text-2xl font-bold">Admin Login</h1>
        <Input
          type="password"
          placeholder="Admin password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && login()}
        />
        {authError && <p className="mt-2 text-sm text-confidence-low">{authError}</p>}
        <Button className="mt-4 w-full" onClick={login}>
          Login
        </Button>
        <Link href="/" className="mt-4 block text-center text-sm text-gray-500 underline">
          ← Home
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <Link href="/" className="text-sm underline">
          Home
        </Link>
      </div>

      <Tabs defaultValue="reports">
        <TabsList>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="routes">Routes</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex gap-2">
            {['pending', 'verified', 'rejected', 'all'].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusFilter === s ? 'default' : 'outline'}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </Button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Date</th>
                  <th className="p-2">Channel</th>
                  <th className="p-2">Contributor</th>
                  <th className="p-2">Text</th>
                  <th className="p-2">Parsed</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b align-top">
                    <td className="p-2 whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-2">{r.channel}</td>
                    <td className="p-2 font-mono text-xs">{truncateId(r.contributor_id)}</td>
                    <td className="max-w-xs p-2 truncate" title={r.raw_text}>
                      {r.raw_text.slice(0, 80)}…
                    </td>
                    <td className="p-2 text-xs">
                      {r.parsed_route_numbers?.join(', ')} · {r.parsed_stages?.join('→')}
                    </td>
                    <td className="p-2">{r.status}</td>
                    <td className="p-2 space-x-1">
                      {r.status === 'pending' && (
                        <>
                          <Button size="sm" onClick={() => reportAction(r.id, 'verify')}>
                            Verify
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              const note = prompt('Rejection note:')
                              if (note) reportAction(r.id, 'reject', note)
                            }}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => reportAction(r.id, 'reparse')}
                          >
                            Re-run NLP
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="routes" className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Route</th>
                  <th className="p-2">Name</th>
                  <th className="p-2">Stages</th>
                  <th className="p-2">Fare</th>
                  <th className="p-2">Confidence</th>
                  <th className="p-2">Confirmed</th>
                  <th className="p-2">Corroborations</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {routes.map((route) => (
                  <tr key={route.id} className="border-b">
                    <td className="p-2 font-bold">{route.route_number}</td>
                    <td className="p-2">{route.name}</td>
                    <td className="max-w-xs p-2 text-xs">{route.stage_names.join(' → ')}</td>
                    <td className="p-2">
                      {route.base_fare_min}–{route.base_fare_max}
                    </td>
                    <td className="p-2 w-32">
                      <div className="h-2 rounded-full bg-gray-200">
                        <div
                          className={`h-2 rounded-full ${confidenceColor(route.confidence_score)}`}
                          style={{ width: `${route.confidence_score * 100}%` }}
                        />
                      </div>
                      <span className="text-xs">{(route.confidence_score * 100).toFixed(0)}%</span>
                    </td>
                    <td className="p-2 text-xs">
                      {route.last_confirmed_at
                        ? new Date(route.last_confirmed_at).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="p-2">{route.corroboration_count}</td>
                    <td className="p-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingRoute(route)
                          setEditFares({
                            min: route.base_fare_min,
                            max: route.base_fare_max,
                            stages: route.stage_names.join(', '),
                          })
                        }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingRoute} onOpenChange={() => setEditingRoute(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Route {editingRoute?.route_number}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Base fare min (KES)</Label>
              <Input
                type="number"
                value={editFares.min}
                onChange={(e) =>
                  setEditFares((f) => ({ ...f, min: parseInt(e.target.value, 10) }))
                }
              />
            </div>
            <div>
              <Label>Base fare max (KES)</Label>
              <Input
                type="number"
                value={editFares.max}
                onChange={(e) =>
                  setEditFares((f) => ({ ...f, max: parseInt(e.target.value, 10) }))
                }
              />
            </div>
            <div>
              <Label>Stages (comma-separated)</Label>
              <Textarea
                value={editFares.stages}
                onChange={(e) =>
                  setEditFares((f) => ({ ...f, stages: e.target.value }))
                }
              />
            </div>
            <Button onClick={saveRoute} className="w-full">
              Save changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  )
}
