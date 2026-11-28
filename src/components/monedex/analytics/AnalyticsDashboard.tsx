'use client'

import { Calendar, Layers, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import type { BudgetMetaItem, MonthlyAnalyticsItem } from '@/actions/monedex/analytics/get-analytics-data'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface AnalyticsDashboardProps {
  months: MonthlyAnalyticsItem[]
  budgets: BudgetMetaItem[]
}

function formatMXN(value: number): string {
  const abs = Math.abs(value)
  const parts = abs.toFixed(2).split('.')
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const sign = value < 0 ? '-' : ''
  return `${sign}MXN ${intFormatted},${parts[1]}`
}

function formatPct(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`
}

export function AnalyticsDashboard({ months, budgets }: AnalyticsDashboardProps): JSX.Element {
  const defaultMonthKey = months.length > 0 ? months[months.length - 1].key : ''

  const [groupMode, setGroupMode] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<string[]>(defaultMonthKey ? [defaultMonthKey] : [])

  const selectedMonths = useMemo(() => {
    const keySet = new Set(selectedKeys)
    return months.filter((m) => keySet.has(m.key))
  }, [months, selectedKeys])

  const handleSelectSingleMonth = (key: string): void => {
    setGroupMode(false)
    setSelectedKeys([key])
  }

  const handleToggleMonthInGroup = (key: string): void => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev
        return prev.filter((k) => k !== key)
      }
      return [...prev, key]
    })
  }

  const handleSelectPreset = (count: number): void => {
    const slice = months.slice(-count).map((m) => m.key)
    setGroupMode(count > 1)
    setSelectedKeys(slice)
  }

  const summary = useMemo(() => {
    const income = selectedMonths.reduce((acc, m) => acc + m.income, 0)
    const expense = selectedMonths.reduce((acc, m) => acc + m.expense, 0)
    const net = income - expense
    const savingsRate = income > 0 ? (net / income) * 100 : 0
    const savedToSavings = selectedMonths.reduce((acc, m) => acc + m.savedToSavings, 0)
    const totalDays = selectedMonths.reduce((acc, m) => acc + m.daysInPeriod, 0)
    const dailyExpense = totalDays > 0 ? expense / totalDays : 0

    let bestMonth: MonthlyAnalyticsItem | null = null
    for (const m of selectedMonths) {
      if (!bestMonth || m.net > bestMonth.net) {
        bestMonth = m
      }
    }

    const catMap: Record<string, number> = {}
    const conMap: Record<string, { total: number, count: number }> = {}

    for (const m of selectedMonths) {
      for (const [cat, val] of Object.entries(m.categories)) {
        catMap[cat] = (catMap[cat] ?? 0) + val
      }
      for (const [con, data] of Object.entries(m.concepts)) {
        const prev = conMap[con] ?? { total: 0, count: 0 }
        conMap[con] = {
          total: prev.total + data.total,
          count: prev.count + data.count
        }
      }
    }

    const topCategories = Object.entries(catMap)
      .map(([name, total]) => ({ name, total: Number(total.toFixed(2)) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12)

    const topConcepts = Object.entries(conMap)
      .map(([name, data]) => ({
        name,
        total: Number(data.total.toFixed(2)),
        count: data.count
      }))
      .sort((a, b) => b.total - a.total || b.count - a.count)
      .slice(0, 12)

    const monthCount = Math.max(1, selectedMonths.length)
    const budgetComparison = budgets.map((b) => {
      const actualTotal = catMap[b.category] ?? 0
      const avgMonthly = Number((actualTotal / monthCount).toFixed(2))
      const diff = Number((avgMonthly - b.amount).toFixed(2))
      return {
        ...b,
        avgMonthly,
        diff
      }
    })

    return {
      income: Number(income.toFixed(2)),
      expense: Number(expense.toFixed(2)),
      net: Number(net.toFixed(2)),
      savingsRate: Number(savingsRate.toFixed(1)),
      savedToSavings: Number(savedToSavings.toFixed(2)),
      dailyExpense: Number(dailyExpense.toFixed(2)),
      bestMonth,
      topCategories,
      topConcepts,
      budgetComparison,
      monthCount
    }
  }, [selectedMonths, budgets])

  const chartData = useMemo(() => {
    const recent = months.slice(-12)
    const selectedSet = new Set(selectedKeys)
    return recent.map((m) => ({
      ...m,
      isSelected: selectedSet.has(m.key)
    }))
  }, [months, selectedKeys])

  if (months.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          No hay movimientos registrados para mostrar en el tablero.
        </CardContent>
      </Card>
    )
  }

  const maxCategoryTotal = summary.topCategories[0]?.total ?? 1
  const periodLabel = selectedMonths.length === 1
    ? selectedMonths[0].label
    : `${selectedMonths.length} meses agrupados`

  return (
    <div className="space-y-5 w-full min-w-0 pb-20 md:pb-6">
      {/* Barra de selector mensual y agrupación */}
      <Card className="min-w-0">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <Calendar className="w-5 h-5 shrink-0 text-monedex-tertiary mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold truncate">Periodo: {periodLabel}</h2>
                <p className="text-xs text-muted-foreground">
                  {groupMode
                    ? 'Toca los meses para sumarlos o quitarlos del grupo'
                    : 'Elige un mes o activa "Agrupar meses" para combinar varios'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !groupMode
                  setGroupMode(next)
                  if (!next && selectedKeys.length > 1) {
                    setSelectedKeys([selectedKeys[selectedKeys.length - 1]])
                  }
                }}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium border transition-colors',
                  groupMode
                    ? 'bg-monedex-tertiary text-monedex-light border-monedex-tertiary'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                )}
              >
                <Layers className="w-4 h-4 shrink-0" />
                Agrupar meses
              </button>

              {months.length >= 3 && (
                <button
                  type="button"
                  onClick={() => { handleSelectPreset(3) }}
                  className="rounded-lg px-3 py-2 text-xs font-medium border border-border hover:bg-muted"
                >
                  Últimos 3 meses
                </button>
              )}

              {months.length >= 6 && (
                <button
                  type="button"
                  onClick={() => { handleSelectPreset(6) }}
                  className="rounded-lg px-3 py-2 text-xs font-medium border border-border hover:bg-muted"
                >
                  Últimos 6 meses
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {months.slice(-12).map((m) => {
              const active = selectedKeys.includes(m.key)
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    if (groupMode) {
                      handleToggleMonthInGroup(m.key)
                    } else {
                      handleSelectSingleMonth(m.key)
                    }
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                    active
                      ? 'bg-monedex-tertiary text-monedex-light border-monedex-tertiary'
                      : 'bg-background text-muted-foreground border-border hover:text-foreground'
                  )}
                >
                  {m.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="min-w-0">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Ingresos</span>
              <TrendingUp className="w-4 h-4 shrink-0 text-emerald-600" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tabular-nums">{formatMXN(summary.income)}</p>
            <p className="text-xs text-muted-foreground truncate">{periodLabel}</p>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Gastos</span>
              <TrendingDown className="w-4 h-4 shrink-0 text-rose-600" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tabular-nums">{formatMXN(summary.expense)}</p>
            <p className="text-xs text-muted-foreground">Sin transferencias entre cuentas</p>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Balance neto</span>
              <PiggyBank className="w-4 h-4 shrink-0 text-monedex-tertiary" />
            </div>
            <p className={cn('text-xl sm:text-2xl font-bold tabular-nums', summary.net >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
              {formatMXN(summary.net)}
            </p>
            <p className="text-xs text-muted-foreground">
              Margen {formatPct(summary.savingsRate)} · Ahorro: {formatMXN(summary.savedToSavings)}
            </p>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>{summary.monthCount === 1 ? 'Gasto promedio diario' : 'Mejor mes del grupo'}</span>
            </div>
            {summary.monthCount === 1
              ? (
                <>
                  <p className="text-xl sm:text-2xl font-bold tabular-nums">{formatMXN(summary.dailyExpense)}</p>
                  <p className="text-xs text-muted-foreground truncate">Por día en {periodLabel}</p>
                </>
                )
              : (
                <>
                  <p className="text-xl sm:text-2xl font-bold">{summary.bestMonth?.label ?? '-'}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Neto: {formatMXN(summary.bestMonth?.net ?? 0)} ({formatPct(summary.bestMonth?.savingsRate ?? 0)})
                  </p>
                </>
                )}
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de líneas mensual */}
      <Card className="min-w-0">
        <CardHeader className="pb-2 px-4 sm:px-6">
          <CardTitle className="text-base sm:text-lg">Evolución mensual: ingresos, gastos y balance neto</CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          <div className="h-64 sm:h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  width={42}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => formatMXN(value)}
                  labelStyle={{ fontWeight: 700 }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Ingresos"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Gastos"
                  stroke="#e11d48"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Balance neto"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Top categorías y conceptos normalizados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base sm:text-lg">Top 12 categorías de gasto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.topCategories.length === 0
              ? <p className="text-sm text-muted-foreground">Sin gastos en el periodo.</p>
              : summary.topCategories.map((c) => {
                const widthPct = Math.max(4, Math.round((c.total / maxCategoryTotal) * 100))
                return (
                  <div key={c.name} className="space-y-1 min-w-0">
                    <div className="flex justify-between gap-2 text-sm font-medium">
                      <span className="truncate">{c.name}</span>
                      <span className="shrink-0 tabular-nums">{formatMXN(c.total)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-monedex-tertiary"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base sm:text-lg">Top 12 conceptos normalizados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="w-full overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground uppercase">
                    <th className="py-2 pr-2 text-left">#</th>
                    <th className="py-2 pr-2 text-left">Concepto</th>
                    <th className="py-2 px-2 text-right">Movs.</th>
                    <th className="py-2 pl-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.topConcepts.length === 0
                    ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-muted-foreground">
                          Sin conceptos registrados en el periodo.
                        </td>
                      </tr>
                      )
                    : summary.topConcepts.map((c, idx) => (
                      <tr key={c.name} className="border-b last:border-b-0">
                        <td className="py-2 pr-2 text-muted-foreground">{idx + 1}</td>
                        <td className="py-2 pr-2 font-medium max-w-[140px] sm:max-w-none truncate">{c.name}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{c.count}</td>
                        <td className="py-2 pl-2 text-right font-semibold tabular-nums whitespace-nowrap">{formatMXN(c.total)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Presupuesto vs Gasto real */}
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-base sm:text-lg">
            Presupuesto vs. Gasto real {summary.monthCount > 1 ? `(promedio de ${summary.monthCount} meses)` : 'mensual'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Vista móvil en tarjetas */}
          <div className="space-y-3 sm:hidden">
            {summary.budgetComparison.map((b) => {
              let statusLabel = 'En meta'
              let badgeVariant: 'default' | 'secondary' | 'destructive' = 'secondary'
              if (b.diff > 50) {
                statusLabel = 'Rebasado'
                badgeVariant = 'destructive'
              } else if (b.diff > 0) {
                statusLabel = 'Casi en meta'
                badgeVariant = 'default'
              }
              return (
                <div key={`${b.name}-${b.category}-mobile`} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{b.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{b.category}</p>
                    </div>
                    <Badge variant={badgeVariant} className="shrink-0">{statusLabel}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t">
                    <div>
                      <p className="text-muted-foreground">Meta</p>
                      <p className="font-medium tabular-nums">{formatMXN(b.amount)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{summary.monthCount > 1 ? 'Prom.' : 'Real'}</p>
                      <p className="font-medium tabular-nums">{formatMXN(b.avgMonthly)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Dif.</p>
                      <p className={cn('font-semibold tabular-nums', b.diff > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                        {b.diff > 0 ? '+' : ''}{formatMXN(b.diff)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Vista escritorio en tabla */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground uppercase">
                  <th className="py-2 text-left">Presupuesto</th>
                  <th className="py-2 text-left">Categoría</th>
                  <th className="py-2 text-right">Meta mensual</th>
                  <th className="py-2 text-right">{summary.monthCount > 1 ? 'Promedio real' : 'Gasto real'}</th>
                  <th className="py-2 text-right">Diferencia</th>
                  <th className="py-2 text-left pl-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {summary.budgetComparison.map((b) => {
                  let statusLabel = 'En meta'
                  let badgeVariant: 'default' | 'secondary' | 'destructive' = 'secondary'
                  if (b.diff > 50) {
                    statusLabel = 'Rebasado'
                    badgeVariant = 'destructive'
                  } else if (b.diff > 0) {
                    statusLabel = 'Casi en meta'
                    badgeVariant = 'default'
                  }
                  return (
                    <tr key={`${b.name}-${b.category}`} className="border-b last:border-b-0">
                      <td className="py-2 font-medium">{b.name}</td>
                      <td className="py-2 text-muted-foreground">{b.category}</td>
                      <td className="py-2 text-right tabular-nums">{formatMXN(b.amount)}</td>
                      <td className="py-2 text-right tabular-nums font-medium">{formatMXN(b.avgMonthly)}</td>
                      <td className={cn('py-2 text-right tabular-nums font-semibold', b.diff > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                        {b.diff > 0 ? '+' : ''}{formatMXN(b.diff)}
                      </td>
                      <td className="py-2 pl-3">
                        <Badge variant={badgeVariant}>{statusLabel}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
