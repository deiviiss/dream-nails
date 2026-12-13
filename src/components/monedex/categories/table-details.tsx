import { ArrowLeft, Calendar, Wallet } from 'lucide-react'
import Link from 'next/link'
import { type JSX } from 'react'
import { DeleteExpense, UpdateExpense } from '@/components/monedex/expenses/buttons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { fetchExpenseByCategory } from '@/lib/data'
import { formatCurrency, formatDateToLocal, formatMethod, getDayName } from '@/lib/helpers'
import { cn } from '@/lib/utils'

interface BudgetSummaryInfo {
  name: string
  categoryName: string
  amount: number
  daysRemaining: number
  monthProgressPct: number
}

function getBudgetStatus(
  budgetAmount: number,
  spentAmount: number,
  daysRemaining: number,
  monthProgressPct: number
): { label: string, variant: 'secondary' | 'destructive', className?: string } {
  const difference = budgetAmount - spentAmount
  if (difference < 0) {
    return { label: 'Rebasado', variant: 'destructive' }
  }
  if (difference === 0 && budgetAmount > 0) {
    return {
      label: 'Completado',
      variant: 'secondary',
      className: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
    }
  }
  const spentPct = budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0
  if (daysRemaining > 0 && spentPct > monthProgressPct + 10) {
    return {
      label: 'Acelerado',
      variant: 'secondary',
      className: 'bg-amber-100 text-amber-800 hover:bg-amber-100'
    }
  }
  return { label: 'En meta', variant: 'secondary' }
}

export default async function CategorysDetailsTable({
  query,
  month,
  year,
  backHref = '/monedex/budget',
  budgetInfo = null
}: {
  query: string
  month: number
  year?: number
  backHref?: string
  budgetInfo?: BudgetSummaryInfo | null
}): Promise<JSX.Element> {
  const expensesByCategory = await fetchExpenseByCategory(Number(query), month, year)
  const totalSpent = expensesByCategory.reduce((sum, expense) => sum + expense.amount, 0)

  const renderSummaryCard = (): JSX.Element => {
    if (!budgetInfo) {
      return (
        <Card className="border border-slate-200 rounded-xl bg-white shadow-sm">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Total gastado en el periodo</p>
              <p className="text-xl sm:text-2xl font-bold tabular-nums text-rose-600">
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">
              {expensesByCategory.length}{' '}
              {expensesByCategory.length === 1 ? 'movimiento' : 'movimientos'}
            </Badge>
          </CardContent>
        </Card>
      )
    }

    const remaining = budgetInfo.amount - totalSpent
    const isOver = remaining < 0
    const rawPct = budgetInfo.amount > 0 ? Math.round((totalSpent / budgetInfo.amount) * 100) : 0
    const barPct = Math.min(rawPct, 100)
    const status = getBudgetStatus(
      budgetInfo.amount,
      totalSpent,
      budgetInfo.daysRemaining,
      budgetInfo.monthProgressPct
    )
    const barColor = isOver
      ? 'bg-rose-500'
      : status.label === 'Acelerado'
        ? 'bg-amber-500'
        : 'bg-emerald-500'

    return (
      <Card className="border border-slate-200 rounded-xl bg-white shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-sm sm:text-base text-slate-900 truncate">
                {budgetInfo.name}
              </p>
              {budgetInfo.categoryName && (
                <p className="text-xs text-muted-foreground truncate">
                  {budgetInfo.categoryName}
                </p>
              )}
            </div>
            <Badge variant={status.variant} className={status.className}>
              {status.label}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 tabular-nums">
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Presupuesto</p>
              <p className="text-sm sm:text-lg font-bold text-slate-900">
                {formatCurrency(budgetInfo.amount)}
              </p>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Gastado</p>
              <p className="text-sm sm:text-lg font-bold text-rose-600">
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] sm:text-xs text-muted-foreground">
                {isOver ? 'Excedido' : 'Restante'}
              </p>
              <p className={cn('text-sm sm:text-lg font-bold', isOver ? 'text-rose-600' : 'text-emerald-600')}>
                {isOver ? '-' : ''}{formatCurrency(Math.abs(remaining))}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={cn('h-full transition-all', barColor)}
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>{rawPct}% usado</span>
              <span>
                {expensesByCategory.length}{' '}
                {expensesByCategory.length === 1 ? 'movimiento' : 'movimientos'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {renderSummaryCard()}

      {expensesByCategory.length === 0
        ? (
          <Card className="border rounded-xl bg-white">
            <CardContent className="py-10 px-4 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                No hay gastos registrados en esta categoría para el periodo seleccionado.
              </p>
              <Button variant="outline" size="sm" className="gap-1.5" asChild>
                <Link href={backHref}>
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver a Presupuesto</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
          )
        : (
          <div className="space-y-2.5">
            {expensesByCategory.map((expense) => {
              const isoDate = expense.expense_date.toISOString()
              return (
                <Card key={expense.id} className="border rounded-xl bg-white shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-semibold text-sm sm:text-base text-slate-900 truncate">
                          {expense.name}
                        </h2>
                        <p className="text-base font-bold tabular-nums text-rose-600 mt-0.5">
                          -{formatCurrency(expense.amount)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <UpdateExpense id={expense.id} />
                        <DeleteExpense id={expense.id} />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2.5 border-t text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{getDayName(isoDate)}, {formatDateToLocal(isoDate)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5" />
                        <span>{expense.wallet.name}</span>
                      </span>
                      <Badge variant="outline" className="text-[11px] font-normal">
                        {formatMethod(expense.method)}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
          )}
    </div>
  )
}
