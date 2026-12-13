import { ArrowLeft, Calendar, Wallet } from 'lucide-react'
import Link from 'next/link'
import { type JSX } from 'react'
import { DeleteExpense, UpdateExpense } from '@/components/monedex/expenses/buttons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { fetchExpenseByCategory } from '@/lib/data'
import { formatCurrency, formatDateToLocal, formatMethod, getDayName } from '@/lib/helpers'

export default async function CategorysDetailsTable({
  query,
  month,
  year,
  backHref = '/monedex/budget'
}: {
  query: string
  month: number
  year?: number
  backHref?: string
}): Promise<JSX.Element> {
  const expensesByCategory = await fetchExpenseByCategory(Number(query), month, year)

  if (expensesByCategory.length === 0) {
    return (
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
  }

  const totalSpent = expensesByCategory.reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <Card className="border rounded-xl bg-white shadow-sm">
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

      {/* Expense cards */}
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
    </div>
  )
}
