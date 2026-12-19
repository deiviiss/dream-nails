import { type Metadata } from 'next'
import type { JSX } from 'react'
import { getUserSessionServer } from '@/actions'
import { fetchExpectedIncomes } from '@/actions/monedex/incomes/fetch-expected-incomes'
import { fetchTotalIcomesPages } from '@/actions/monedex/incomes/fetch-total-incomes-pages'
import { getIncomeByCategory } from '@/actions/monedex/incomes/get-income-by-category'
import Breadcrumbs from '@/components/monedex/breadcrumbs'
import FilterMonth from '@/components/monedex/filter-month'
import { ExpectedIncomesSection } from '@/components/monedex/incomes/expected-incomes-section'
import { CreateIncome } from '@/components/monedex/incomes/income-buttons'
import IncomeByCategorySection from '@/components/monedex/incomes/income-by-category'
import IncomesTable from '@/components/monedex/incomes/income-table'
import Pagination from '@/components/monedex/pagination'
import Search from '@/components/monedex/search'

export const metadata: Metadata = {
  title: 'Ingresos'
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function IncomesPage(props: {
  searchParams: SearchParams
}): Promise<JSX.Element> {
  const searchParams = await props.searchParams
  const query = String(searchParams.query || '')
  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()
  const month = Number(searchParams.month || currentMonth)
  const year = Number(searchParams.year || currentYear)

  const currentPage = Number(searchParams?.page) || 1

  const user = await getUserSessionServer()
  const isAdmin = user?.role === 'admin'

  const [totalPages, { incomeByCategory, totalIncome }, expectedIncomes] = await Promise.all([
    fetchTotalIcomesPages(query, Number(month), Number(year)),
    getIncomeByCategory(Number(month), Number(year)),
    fetchExpectedIncomes(Number(month), Number(year))
  ])

  return (
    <main className='space-y-4'>
      <Breadcrumbs
        breadcrumbs={[{ label: 'Ingresos', href: '/monedex/incomes', active: true }]}
        className="mb-0"
      />

      <div className='flex h-10 items-center'>
        <FilterMonth />
      </div>

      <ExpectedIncomesSection items={expectedIncomes} />

      <IncomeByCategorySection incomeByCategory={incomeByCategory} totalIncome={totalIncome} />

      <div className='my-3 flex items-center justify-between gap-2 md:mt-8'>
        <Search placeholder='Buscar ingresos...' />
        <div className='hidden md:block'>
          <CreateIncome />
        </div>
      </div>

      <div className='flex flex-col gap-2 pt-5'>

        <IncomesTable query={query} currentPage={currentPage} month={month} year={year} isAdmin={isAdmin} />

        <div className="mt-5 flex w-full justify-center">
          <Pagination totalPages={totalPages} />
        </div>
      </div>
    </main>
  )
}
