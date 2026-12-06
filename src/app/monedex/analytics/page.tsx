import { getAnalyticsData } from '@/actions/monedex/analytics/get-analytics-data'
import { AnalyticsDashboard } from '@/components/monedex/analytics/AnalyticsDashboard'
import Breadcrumbs from '@/components/monedex/breadcrumbs'

import type { JSX } from "react";

export default async function AnalyticsPage(): Promise<JSX.Element> {
  const { ok, months, message } = await getAnalyticsData()

  return (
    <section className="space-y-4 w-full min-w-0 overflow-x-hidden">
      <Breadcrumbs
        breadcrumbs={[
          { label: 'Inicio', href: '/monedex/dashboard' },
          { label: 'Analítica', href: '/monedex/analytics', active: true }
        ]}
      />

      {!ok
        ? (
          <div className="rounded-lg border p-6 text-sm text-muted-foreground">
            {message ?? 'No se pudo cargar la analítica.'}
          </div>
          )
        : (
          <AnalyticsDashboard months={months} />
          )}
    </section>
  )
}
