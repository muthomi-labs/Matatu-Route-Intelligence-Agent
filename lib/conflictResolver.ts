import { createServerClient } from './supabase'

export async function mergeReportIntoRoute(reportId: string) {
  const supabase = createServerClient()

  const { data: report } = await supabase
    .from('reports')
    .select('*')
    .eq('id', reportId)
    .single()

  if (!report || !report.parsed_route_numbers?.length) {
    throw new Error('Report has no parsed route numbers')
  }

  const { data: contributor } = await supabase
    .from('contributors')
    .select('trust_score, reports_verified')
    .eq('id', report.contributor_id)
    .single()

  const trustScore = contributor?.trust_score || 0.5
  const corroborationWeight = trustScore * 2

  for (const routeNumber of report.parsed_route_numbers) {
    const { data: existingRoutes } = await supabase
      .from('routes')
      .select('*')
      .eq('route_number', routeNumber)

    if (!existingRoutes?.length) continue

    const existing = existingRoutes[0]
    const reportedStages: string[] = report.parsed_stages || []
    const existingStages: string[] = existing.stage_names || []

    const matchingStages = reportedStages.filter((s) =>
      existingStages.some((e) => e.toLowerCase() === s.toLowerCase())
    ).length

    const matchRatio =
      reportedStages.length > 0
        ? matchingStages /
          Math.max(reportedStages.length, existingStages.length)
        : 0

    if (matchRatio >= 0.8) {
      const newCount = existing.corroboration_count + corroborationWeight
      const newConfidence = Math.min(
        0.95,
        existing.confidence_score + 0.05 * trustScore
      )

      await supabase
        .from('routes')
        .update({
          confidence_score: newConfidence,
          corroboration_count: newCount,
          last_confirmed_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
    } else if (matchRatio >= 0.5) {
      await supabase.from('routes').insert({
        route_number: routeNumber,
        name: `${existing.name} (variant)`,
        stage_names: reportedStages,
        stage_ids: [],
        base_fare_min: report.parsed_fare
          ? report.parsed_fare - 10
          : existing.base_fare_min,
        base_fare_max: report.parsed_fare
          ? report.parsed_fare + 10
          : existing.base_fare_max,
        peak_multiplier: existing.peak_multiplier,
        rain_multiplier: existing.rain_multiplier,
        confidence_score: 0.3,
        corroboration_count: 1,
        last_confirmed_at: new Date().toISOString(),
      })
    }

    if (report.parsed_fare) {
      const fareDiff =
        Math.abs(report.parsed_fare - existing.base_fare_min) /
        existing.base_fare_min
      if (fareDiff > 0.2) {
        await supabase
          .from('routes')
          .update({
            base_fare_min: Math.min(
              existing.base_fare_min,
              report.parsed_fare - 10
            ),
            base_fare_max: Math.max(
              existing.base_fare_max,
              report.parsed_fare + 10
            ),
          })
          .eq('id', existing.id)
      }
    }
  }

  await supabase.from('contributors').upsert({
    id: report.contributor_id,
    reports_verified: (contributor?.reports_verified || 0) + 1,
    trust_score: Math.min(1.0, (contributor?.trust_score || 0.5) + 0.05),
  })

  await supabase
    .from('reports')
    .update({ status: 'verified' })
    .eq('id', reportId)
}

export async function rejectReport(reportId: string, adminNote: string) {
  const supabase = createServerClient()

  const { data: report } = await supabase
    .from('reports')
    .select('contributor_id')
    .eq('id', reportId)
    .single()

  if (report) {
    const { data: contributor } = await supabase
      .from('contributors')
      .select('trust_score, reports_rejected')
      .eq('id', report.contributor_id)
      .single()

    await supabase.from('contributors').upsert({
      id: report.contributor_id,
      reports_rejected: (contributor?.reports_rejected || 0) + 1,
      trust_score: Math.max(0.1, (contributor?.trust_score || 0.5) - 0.1),
    })
  }

  await supabase
    .from('reports')
    .update({
      status: 'rejected',
      admin_note: adminNote,
    })
    .eq('id', reportId)
}
