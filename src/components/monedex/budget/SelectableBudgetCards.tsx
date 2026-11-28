'use client'

import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface BudgetCategoryItem {
  id: number
  name: string
  budgetAmount: number
  paidAmount: number
  difference: number
  differencePercentage: number
  expenseCategoryId: number
}

type BudgetSortKey = 'over-first' | 'ok-first' | 'budget-desc' | 'paid-desc' | 'name-asc'

function formatMXN(value: number): string {
  const abs = Math.abs(value)
  const parts = abs.toFixed(2).split('.')
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const sign = value < 0 ? '-' : ''
  return `${sign}MXN ${intFormatted},${parts[1]}`
}

export default function SelectableBudgetCards({
  categories,
  daysRemaining = 0,
  monthProgressPct = 100
}: {
  categories: BudgetCategoryItem[]
  field?: 'budgetAmount' | 'paidAmount' | 'difference'
  daysRemaining?: number
  monthProgressPct?: number
}) {
  const [sortBy, setSortBy] = useState<BudgetSortKey>('over-first')

  const sortedCategories = useMemo(() => {
    const list = [...categories]
    switch (sortBy) {
      case 'ok-first':
        return list.sort((a, b) => b.difference - a.difference)
      case 'budget-desc':
        return list.sort((a, b) => b.budgetAmount - a.budgetAmount)
      case 'paid-desc':
        return list.sort((a, b) => b.paidAmount - a.paidAmount)
      case 'name-asc':
        return list.sort((a, b) => a.name.localeCompare(b.name))
      default:
        return list.sort((a, b) => a.difference - b.difference)
    }
  }, [categories, sortBy])

  const getStatus = (cat: BudgetCategoryItem): { label: string, variant: 'default' | 'secondary' | 'destructive' } => {
    const isOver = cat.difference < 0
    if (isOver) return { label: 'Rebasado', variant: 'destructive' }
    const spentPct = cat.budgetAmount > 0 ? (cat.paidAmount / cat.budgetAmount) * 100 : 0
    if (daysRemaining > 0 && spentPct > monthProgressPct + 10) {
      return { label: 'Acelerado', variant: 'default' }
    }
    return { label: 'En meta', variant: 'secondary' }
  }

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <CardTitle className="text-base sm:text-lg">
          Presupuesto vs. Gasto real mensual
        </CardTitle>
        <select
          aria-label="Ordenar categorías de presupuesto"
          value={sortBy}
          onChange={(e) => { setSortBy(e.target.value as BudgetSortKey) }}
          className="rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium w-full sm:w-auto"
        >
          <option value="over-first">Rebasados primero</option>
          <option value="ok-first">En meta primero</option>
          <option value="budget-desc">Mayor meta mensual</option>
          <option value="paid-desc">Mayor gasto real</option>
          <option value="name-asc">Nombre (A–Z)</option>
        </select>
      </CardHeader>

      <CardContent>
        {/* Vista móvil en tarjetas limpias */}
        <div className="space-y-3 sm:hidden">
          {sortedCategories.map((cat) => {
            const status = getStatus(cat)
            const diffDisplay = cat.paidAmount - cat.budgetAmount
            const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
            return (
              <div key={`${cat.id}-mobile`} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{cat.name}</p>
                    {daysRemaining > 0 && cat.difference > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Quedan {formatMXN(dailyAllowance)}/día ({daysRemaining} d)
                      </p>
                    )}
                  </div>
                  <Badge variant={status.variant} className="shrink-0">{status.label}</Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t">
                  <div>
                    <p className="text-muted-foreground">Meta</p>
                    <p className="font-medium tabular-nums">{formatMXN(cat.budgetAmount)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Real</p>
                    <p className="font-medium tabular-nums">{formatMXN(cat.paidAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground">Dif.</p>
                    <p className={cn('font-semibold tabular-nums', diffDisplay > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                      {diffDisplay > 0 ? '+' : ''}{formatMXN(diffDisplay)}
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
                <th className="py-2 text-right">Meta mensual</th>
                <th className="py-2 text-right">Gasto real</th>
                <th className="py-2 text-right">Diferencia</th>
                {daysRemaining > 0 && <th className="py-2 text-right">Ritmo / día</th>}
                <th className="py-2 text-left pl-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {sortedCategories.map((cat) => {
                const status = getStatus(cat)
                const diffDisplay = cat.paidAmount - cat.budgetAmount
                const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
                return (
                  <tr key={cat.id} className="border-b last:border-b-0">
                    <td className="py-2 font-medium">{cat.name}</td>
                    <td className="py-2 text-right tabular-nums">{formatMXN(cat.budgetAmount)}</td>
                    <td className="py-2 text-right tabular-nums font-medium">{formatMXN(cat.paidAmount)}</td>
                    <td className={cn('py-2 text-right tabular-nums font-semibold', diffDisplay > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                      {diffDisplay > 0 ? '+' : ''}{formatMXN(diffDisplay)}
                    </td>
                    {daysRemaining > 0 && (
                      <td className="py-2 text-right tabular-nums text-xs text-muted-foreground">
                        {cat.difference > 0 ? `${formatMXN(dailyAllowance)}/d` : '-'}
                      </td>
                    )}
                    <td className="py-2 pl-3">
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
