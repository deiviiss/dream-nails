import { BarChart3 } from 'lucide-react'
import Link from 'next/link'
import { getUserSessionServer } from '@/actions'
import { getBudgetSummary } from '@/actions/monedex/budget/get-budget-summary'
import { getUnbudgetedExpenses } from '@/actions/monedex/budget/get-unbudgeted-expenses'
import { getAllWalletsSummary } from '@/actions/monedex/wallets/get-all-wallet-summary'
import Breadcrumbs from '@/components/monedex/breadcrumbs'
import { BudgetHealthWidget } from '@/components/monedex/dashboard/BudgetHealthWidget'
import { MetricCard } from '@/components/monedex/wallets/MetricCard'
import { PhysicalAmountModal } from '@/components/monedex/wallets/physical-amount-modal'

import type { JSX } from "react";

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function DashboardPage(props: { searchParams: SearchParams }): Promise<JSX.Element> {
  const searchParams = await props.searchParams
  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()
  const month = Number(searchParams.month) || Number(currentMonth)
  const year = Number(searchParams.year) || currentYear

  const user = await getUserSessionServer()
  const isAdmin = user?.role === 'admin'

  const [walletsResult, budgetResult, unbudgetedResult] = await Promise.all([
    getAllWalletsSummary({ month, year }),
    getBudgetSummary({ month, year }),
    getUnbudgetedExpenses({ month, year })
  ])

  const { walletsSummary, globalSummary } = walletsResult

  if (!walletsSummary || !globalSummary) {
    return <div>Wallet not found</div>
  }

  const wallets = walletsSummary.map(w => ({
    id: w.id,
    name: w.name,
    balance: w.balance,
    excludeFromBalance: w.excludeFromBalance,
    change: w.change,
    difference: w.difference,
    differencePercentage: w.differencePercentage,
    physical: w.physical,
    type: w.type
  }))

  return (
    <section>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <Breadcrumbs breadcrumbs={[{ label: 'Wallets', href: '/monedex/wallets', active: true }]} />
        <div className="flex items-center gap-2">
          <Link
            href="/monedex/analytics"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white text-slate-900 px-3 py-2 text-xs sm:text-sm font-medium shadow-sm hover:bg-slate-100 transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-monedex-tertiary" />
            <span>Analítica</span>
          </Link>
          {/* Physical Amount Modal Trigger - Admin only */}
          {isAdmin && (
            <div>
              <PhysicalAmountModal wallets={wallets} />
            </div>
          )}
        </div>
      </div>

      {budgetResult.ok && budgetResult.budgetCategories && budgetResult.globalSummary && (
        <BudgetHealthWidget
          budgetCategories={budgetResult.budgetCategories}
          totalBudget={budgetResult.globalSummary.totalBudget}
          totalPaid={budgetResult.globalSummary.totalPaid}
          totalPending={budgetResult.globalSummary.totalPending}
          totalExceeded={budgetResult.globalSummary.totalExceeded}
          totalUnbudgeted={unbudgetedResult.ok ? (unbudgetedResult.totalUnbudgeted ?? 0) : 0}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <MetricCard
          title="Total"
          balance={globalSummary.totalBalance}
          change={globalSummary.change}
          difference={globalSummary.difference}
          differencePercentage={globalSummary.differencePercentage}
          physicalAmount={globalSummary.physical}
          type="total"
        />
        {walletsSummary.map(wallet => (
          <MetricCard
            key={wallet.id}
            title={wallet.name}
            balance={wallet.balance}
            change={wallet.change}
            difference={wallet.difference}
            differencePercentage={wallet.differencePercentage}
            physicalAmount={wallet.physical}
            type={wallet.type}
            excludeFromBalance={wallet.excludeFromBalance}
          />
        ))}
      </div>
    </section>
  )
}
