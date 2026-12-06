'use client'

import { ArrowUpDown, Calendar, Check, ChevronDown, Layers, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState, type JSX } from 'react';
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
import type { MonthlyAnalyticsItem } from '@/actions/monedex/analytics/get-analytics-data'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface AnalyticsDashboardProps {
  months: MonthlyAnalyticsItem[]
}

type ConceptSortKey = 'total-desc' | 'total-asc' | 'count-desc' | 'count-asc' | 'name-asc' | 'name-desc'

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

export function AnalyticsDashboard({ months }: AnalyticsDashboardProps): JSX.Element {
  const defaultMonthKey = months.length > 0 ? months[months.length - 1].key : ''

  const [groupMode, setGroupMode] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<string[]>(defaultMonthKey ? [defaultMonthKey] : [])
  const [conceptSort, setConceptSort] = useState<ConceptSortKey>('total-desc')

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
      monthCount
    }
  }, [selectedMonths])

  const chartData = useMemo(() => {
    const recent = months.slice(-12)
    const selectedSet = new Set(selectedKeys)
    return recent.map((m) => ({
      ...m,
      isSelected: selectedSet.has(m.key)
    }))
  }, [months, selectedKeys])

  const sortedConcepts = useMemo(() => {
    const list = [...summary.topConcepts]
    switch (conceptSort) {
      case 'total-asc':
        return list.sort((a, b) => a.total - b.total)
      case 'count-desc':
        return list.sort((a, b) => b.count - a.count || b.total - a.total)
      case 'count-asc':
        return list.sort((a, b) => a.count - b.count || a.total - b.total)
      case 'name-asc':
        return list.sort((a, b) => a.name.localeCompare(b.name))
      case 'name-desc':
        return list.sort((a, b) => b.name.localeCompare(a.name))
      default:
        return list.sort((a, b) => b.total - a.total || b.count - a.count)
    }
  }, [summary.topConcepts, conceptSort])

  if (months.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          No hay movimientos registrados para mostrar en el tablero.
        </CardContent>
      </Card>
    )
  }

  const toggleConceptSort = (col: 'name' | 'count' | 'total'): void => {
    setConceptSort((prev) => {
      if (col === 'total') return prev === 'total-desc' ? 'total-asc' : 'total-desc'
      if (col === 'count') return prev === 'count-desc' ? 'count-asc' : 'count-desc'
      return prev === 'name-asc' ? 'name-desc' : 'name-asc'
    })
  }

  const maxCategoryTotal = summary.topCategories[0]?.total ?? 1
  const periodLabel = selectedMonths.length === 1
    ? selectedMonths[0].label
    : `${selectedMonths.length} meses agrupados`

  return (
    <div className="space-y-5 w-full min-w-0 pb-20 md:pb-6">
      {/* Barra compacta de selector mensual y agrupación */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold truncate">Analítica de Monedex</h1>
          <p className="text-xs text-muted-foreground">
            {groupMode
              ? `Mostrando ${selectedMonths.map((m) => m.label).join(', ')}`
              : `Vista mensual · ${periodLabel}`}
          </p>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-xs sm:text-sm font-medium shadow-sm hover:bg-muted transition-colors"
            >
              <Calendar className="w-4 h-4 text-monedex-tertiary shrink-0" />
              <span>{periodLabel}</span>
              {groupMode && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  Agrupado
                </Badge>
              )}
              <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 sm:w-80 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b">
              <span className="text-xs font-semibold uppercase text-muted-foreground">
                Selector de meses
              </span>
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
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors',
                  groupMode
                    ? 'bg-monedex-tertiary text-monedex-light border-monedex-tertiary'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                Agrupar meses
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => { handleSelectSingleMonth(defaultMonthKey) }}
                className="rounded-md px-2 py-1 text-xs border border-border hover:bg-muted"
              >
                Mes actual
              </button>
              {months.length >= 3 && (
                <button
                  type="button"
                  onClick={() => { handleSelectPreset(3) }}
                  className="rounded-md px-2 py-1 text-xs border border-border hover:bg-muted"
                >
                  Últimos 3 meses
                </button>
              )}
              {months.length >= 6 && (
                <button
                  type="button"
                  onClick={() => { handleSelectPreset(6) }}
                  className="rounded-md px-2 py-1 text-xs border border-border hover:bg-muted"
                >
                  Últimos 6 meses
                </button>
              )}
            </div>

            <div className="max-h-56 overflow-y-auto grid grid-cols-2 gap-1.5 pt-1">
              {[...months].reverse().map((m) => {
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
                      'flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors text-left',
                      active
                        ? 'bg-monedex-tertiary text-monedex-light border-monedex-tertiary'
                        : 'bg-background text-foreground border-border hover:bg-muted'
                    )}
                  >
                    <span className="truncate">{m.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>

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
                    <th className="py-2 pr-2 text-left">
                      <button
                        type="button"
                        onClick={() => { toggleConceptSort('name') }}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Concepto
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => { toggleConceptSort('count') }}
                        className="inline-flex items-center gap-1 hover:text-foreground ml-auto"
                      >
                        Movs.
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => { toggleConceptSort('total') }}
                        className="inline-flex items-center gap-1 hover:text-foreground ml-auto"
                      >
                        Total
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedConcepts.length === 0
                    ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-muted-foreground">
                          Sin conceptos registrados en el periodo.
                        </td>
                      </tr>
                      )
                    : sortedConcepts.map((c, idx) => (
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
    </div>
  )
}
