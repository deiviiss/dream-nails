import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { type JSX } from 'react'
import Breadcrumbs from '@/components/monedex/breadcrumbs'
import CategorysDetailsTable from '@/components/monedex/categories/table-details'
import { Button } from '@/components/ui/button'
import { fetchCategoryById } from '@/lib/data'
import prisma from '@/lib/prisma'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function CategoryExpensesPage(props: {
  searchParams: SearchParams
}): Promise<JSX.Element> {
  const searchParams = await props.searchParams

  const query = String(searchParams.query || '')
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  const month = Number(searchParams.month) || currentMonth
  const year = Number(searchParams.year) || currentYear
  const categoryId = Number(query)
  const isValidCategoryId = !Number.isNaN(categoryId) && categoryId > 0

  const [category, budgetCategory] = isValidCategoryId
    ? await Promise.all([
      fetchCategoryById(categoryId),
      prisma.budgetCategory.findFirst({
        where: { expense_category_id: categoryId },
        select: { name: true, amount: true }
      })
    ])
    : [null, null]

  const isCurrentMonth = month === currentMonth && year === currentYear
  const daysInMonth = new Date(year, month, 0).getDate()
  const daysRemaining = isCurrentMonth ? Math.max(1, daysInMonth - now.getDate() + 1) : 0
  const monthProgressPct = isCurrentMonth ? (now.getDate() / daysInMonth) * 100 : 100

  const backHref = `/monedex/budget?month=${month}&year=${year}`
  const periodLabel = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric'
  }).format(new Date(Date.UTC(year, month - 1, 15)))

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          breadcrumbs={[
            { label: 'Presupuesto', href: backHref },
            {
              label: budgetCategory?.name ?? category?.name ?? 'Detalle de gastos',
              href: `/monedex/categories/expenses?query=${query}&month=${month}&year=${year}`,
              active: true
            }
          ]}
          className="mb-0"
        />

        <Button variant="outline" size="sm" className="gap-1.5" asChild>
          <Link href={backHref}>
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Presupuesto</span>
          </Link>
        </Button>
      </div>

      <p className="text-xs sm:text-sm text-white/75 capitalize">
        Movimientos de {periodLabel}
      </p>

      <CategorysDetailsTable
        query={query}
        month={month}
        year={year}
        backHref={backHref}
        budgetInfo={budgetCategory
          ? {
              name: budgetCategory.name,
              categoryName: category?.name ?? '',
              amount: budgetCategory.amount,
              daysRemaining,
              monthProgressPct
            }
          : null}
      />
    </main>
  )
}
