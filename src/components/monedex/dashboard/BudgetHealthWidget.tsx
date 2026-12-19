'use client'

import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Wallet } from 'lucide-react'
import Link from 'next/link'
import { useState, type JSX } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { getBudgetCategoryStatus } from '@/lib/budget-status'
import { formatCurrency } from '@/lib/helpers'

interface BudgetCategoryItem {
  id: number
  name: string
  budgetAmount: number
  paidAmount: number
}

interface BudgetHealthWidgetProps {
  budgetCategories: BudgetCategoryItem[]
  totalBudget: number
  totalPaid: number
  totalPending: number
  totalExceeded: number
  totalUnbudgeted: number
}

export function BudgetHealthWidget({
  budgetCategories,
  totalBudget,
  totalPaid,
  totalPending,
  totalExceeded,
  totalUnbudgeted
}: BudgetHealthWidgetProps): JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false)

  if (budgetCategories.length === 0 && totalUnbudgeted === 0) {
    return null
  }

  const alertCategories = budgetCategories
    .map((cat) => {
      const result = getBudgetCategoryStatus(cat.budgetAmount, cat.paidAmount)
      return {
        ...cat,
        ...result
      }
    })
    .filter((cat) => cat.status === 'warning' || cat.status === 'exceeded')
    .sort((a, b) => b.spentPct - a.spentPct)
    .slice(0, 4)

  const globalPct = totalBudget > 0 ? Math.min((totalPaid / totalBudget) * 100, 100) : 0

  return (
    <Card className="border bg-white text-slate-900 shadow-sm">
      <CardContent className="px-4 py-2.5 space-y-3">
        {/* Compact 1-line bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Wallet className="w-4 h-4 text-monedex-tertiary" />
              <span>Presupuesto:</span>
            </span>
            <span className="text-slate-600">
              Restante{' '}
              <strong className="text-emerald-600 tabular-nums">
                {formatCurrency(totalPending)}
              </strong>
            </span>
            {totalExceeded > 0 && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-rose-600 font-semibold tabular-nums">
                  +{formatCurrency(totalExceeded)} excedido
                </span>
              </>
            )}
            <span className="text-slate-300">·</span>
            <span className="text-slate-600">
              Sin presupuesto{' '}
              <strong className={`tabular-nums ${totalUnbudgeted > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {formatCurrency(totalUnbudgeted)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => { setIsExpanded((prev) => !prev) }}
              className="inline-flex items-center gap-1 font-medium text-monedex-tertiary hover:underline"
            >
              <span>{isExpanded ? 'Ocultar detalle' : 'Ver detalle'}</span>
              {isExpanded
                ? <ChevronUp className="w-3.5 h-3.5" />
                : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {!isExpanded && (
              <Link
                href="/monedex/budget"
                className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"
              >
                <span>Ir a Presupuesto</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="pt-3 border-t border-slate-100 space-y-4">

        {/* Global summary + Unbudgeted */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>Restante en categorías en meta</span>
              <Link
                href="/monedex/budget"
                className="inline-flex items-center gap-1 font-medium text-monedex-tertiary hover:underline shrink-0"
              >
                <span>Ir a Presupuesto</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-lg font-bold tabular-nums text-slate-900">
                {formatCurrency(totalPending)}
              </p>
              <span className="text-xs tabular-nums font-medium text-slate-600">
                {formatCurrency(totalPaid)} / {formatCurrency(totalBudget)}
              </span>
            </div>
            {totalExceeded > 0 && (
              <p className="text-xs font-semibold text-rose-600 tabular-nums">
                +{formatCurrency(totalExceeded)} excedido
              </p>
            )}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all ${totalExceeded > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${globalPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Gastos sin presupuesto asignado</span>
              {totalUnbudgeted > 0 && (
                <Link
                  href="/monedex/unbudgeted-expenses"
                  className="font-medium text-monedex-tertiary hover:underline"
                >
                  Revisar →
                </Link>
              )}
            </div>
            <p className={`text-lg font-bold tabular-nums mt-1 ${totalUnbudgeted > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {formatCurrency(totalUnbudgeted)}
            </p>
            <p className="text-xs text-slate-500">
              {totalUnbudgeted > 0
                ? 'Gastos en categorías fuera de tu presupuesto mensual'
                : 'Sin fugas fuera de presupuesto este mes'}
            </p>
          </div>
        </div>

        {/* Alert categories */}
        {alertCategories.length > 0
          ? (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Categorías en alerta (≥ 80% o excedidas)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {alertCategories.map((cat) => {
                  const isExceeded = cat.status === 'exceeded'
                  const barPct = Math.min(cat.spentPct, 100)
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-lg border px-3 py-2 text-xs space-y-1.5 ${
                        isExceeded
                          ? 'border-rose-200 bg-rose-50/70 text-rose-950'
                          : 'border-amber-200 bg-amber-50/70 text-amber-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-medium">
                        <span className="truncate">{cat.name}</span>
                        <span className="tabular-nums shrink-0">
                          {cat.spentPct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                        <div
                          className={`h-full ${isExceeded ? 'bg-rose-500' : 'bg-amber-500'}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] opacity-90 tabular-nums">
                        <span>{formatCurrency(cat.paidAmount)} / {formatCurrency(cat.budgetAmount)}</span>
                        <span className="font-semibold">
                          {isExceeded
                            ? `Excedido ${formatCurrency(Math.abs(cat.difference))}`
                            : `Quedan ${formatCurrency(cat.difference)}`}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            )
          : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Todas tus categorías presupuestadas están bajo control este mes.</span>
            </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
