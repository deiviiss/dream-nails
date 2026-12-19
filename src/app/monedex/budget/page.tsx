import { type JSX } from 'react'
import { RiMoneyDollarCircleLine, RiTimeLine, RiWalletLine } from 'react-icons/ri'
import { getBudgetSummary } from '@/actions/monedex/budget/get-budget-summary'
import { getExpenseCategories } from '@/actions/monedex/budget/get-expense-categories'
import { getReserves } from '@/actions/monedex/reserves/get-reserves'
import { getWalletsForForm } from '@/actions/monedex/wallets/get-wallets-for-form'
import Breadcrumbs from '@/components/monedex/breadcrumbs'
import { BudgetTabsShell } from '@/components/monedex/budget/BudgetTabsShell'
import SelectableBudgetCards from '@/components/monedex/budget/SelectableBudgetCards'
import FilterMonth from '@/components/monedex/filter-month'
import { ReservesSection } from '@/components/monedex/reserves/ReservesSection'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/helpers'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function BudgetPage(props: {
  searchParams: SearchParams
}): Promise<JSX.Element> {
  const searchParams = await props.searchParams
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  const month = Number(searchParams.month) || currentMonth
  const year = Number(searchParams.year) || currentYear

  const [budgetResult, reservesResult, walletsResult, categoriesResult] = await Promise.all([
    getBudgetSummary({ month, year }),
    getReserves(),
    getWalletsForForm(),
    getExpenseCategories()
  ])

  const { budgetCategories, globalSummary } = budgetResult

  if (!budgetCategories || !globalSummary) {
    return <div>Error loading budget data</div>
  }

  const freeMoneyReal = globalSummary.balanceTotal - globalSummary.totalPending
  const projectedClose = freeMoneyReal + globalSummary.totalExpectedIncome
  const isCurrentMonth = month === currentMonth && year === currentYear
  const daysInMonth = new Date(year, month, 0).getDate()
  const daysRemaining = isCurrentMonth ? Math.max(1, daysInMonth - now.getDate() + 1) : 0
  const monthProgressPct = isCurrentMonth ? (now.getDate() / daysInMonth) * 100 : 100

  const wallets = walletsResult.ok
    ? walletsResult.wallets.map((w) => ({ id: w.id, name: w.name }))
    : []

  const expenseCategories = categoriesResult.ok && categoriesResult.expenseCategories
    ? categoriesResult.expenseCategories.map((c) => ({ id: c.id, name: c.name }))
    : []

  const monthlyContent = (
    <>
      {/* Global Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Dinero libre real</span>
              <RiMoneyDollarCircleLine className="w-4 h-4 shrink-0 text-emerald-600" />
            </div>
            <p className={`text-xl sm:text-2xl font-bold tabular-nums ${freeMoneyReal >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(freeMoneyReal)}
            </p>
            {globalSummary.totalExpectedIncome > 0
              ? (
                <div className={`mt-1 inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${projectedClose >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  <span>Cierre proyectado: {formatCurrency(projectedClose)}</span>
                  <span className="font-normal opacity-80">(+{formatCurrency(globalSummary.totalExpectedIncome)})</span>
                </div>
                )
              : (
                <p className="text-xs text-muted-foreground truncate">
                  Balance Total: {formatCurrency(globalSummary.balanceTotal)}
                </p>
                )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Presupuesto total</span>
              <RiWalletLine className="w-4 h-4 shrink-0 text-muted-foreground" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tabular-nums">
              {formatCurrency(globalSummary.totalBudget)}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              Suma de {budgetCategories.length} categorías
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Total pagado</span>
              <RiMoneyDollarCircleLine
                className={`w-4 h-4 shrink-0 ${globalSummary.totalExceeded > 0 ? 'text-rose-600' : 'text-emerald-600'}`}
              />
            </div>
            <p className={`text-xl sm:text-2xl font-bold tabular-nums ${globalSummary.totalExceeded > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {formatCurrency(globalSummary.totalPaid)}
            </p>
            <p className={`text-xs truncate ${globalSummary.totalExceeded > 0 ? 'text-rose-600 font-medium' : 'text-muted-foreground'}`}>
              {globalSummary.totalExceeded > 0
                ? `Incluye +${formatCurrency(globalSummary.totalExceeded)} excedidos`
                : 'Gastos del mes'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase font-medium">
              <span>Pendiente</span>
              <RiTimeLine className="w-4 h-4 shrink-0 text-orange-600" />
            </div>
            <p className="text-xl sm:text-2xl font-bold tabular-nums text-orange-600">
              {formatCurrency(globalSummary.totalPending)}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              Por gastar en categorías en meta
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Budget Categories */}
      <div className="space-y-4">
        <div className="flex justify-between">
          <h2 className="text-lg font-semibold text-monedex-light">Categorías de Presupuesto</h2>
          <h2 className="text-lg font-semibold text-monedex-light">
            {budgetCategories.length}
          </h2>
        </div>

        {budgetCategories.length === 0
          ? (
            <Card className="border rounded-xl">
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No hay categorías de presupuesto configuradas</p>
              </CardContent>
            </Card>
            )
          : (
            <SelectableBudgetCards
              categories={budgetCategories}
              field="budgetAmount"
              daysRemaining={daysRemaining}
              monthProgressPct={monthProgressPct}
              month={month}
              year={year}
            />
            )}
      </div>
    </>
  )

  return (
    <section className="space-y-4">
      <Breadcrumbs
        breadcrumbs={[{ label: 'Presupuesto', href: '/monedex/budget', active: true }]}
        className="mb-0"
      />

      <BudgetTabsShell
        reservesCount={reservesResult.reserves.length}
        monthlyFilter={<FilterMonth />}
        monthlyContent={monthlyContent}
        reservesContent={(
          <ReservesSection
            reserves={reservesResult.reserves}
            totalSaved={reservesResult.totalSaved}
            wallets={wallets}
            expenseCategories={expenseCategories}
          />
        )}
      />
    </section>
  )
}
