import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { type JSX } from 'react'
import Breadcrumbs from '@/components/monedex/breadcrumbs'
import CategorysDetailsTable from '@/components/monedex/categories/table-details'
import { Button } from '@/components/ui/button'
import { fetchCategoryById } from '@/lib/data'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function CategoryExpensesPage(props: {
  searchParams: SearchParams
}): Promise<JSX.Element> {
  const searchParams = await props.searchParams

  const query = String(searchParams.query || '')
  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()
  const month = Number(searchParams.month) || Number(currentMonth)
  const year = Number(searchParams.year) || currentYear
  const categoryId = Number(query)

  const category = Number.isNaN(categoryId) || categoryId <= 0
    ? null
    : await fetchCategoryById(categoryId)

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
              label: category?.name ?? 'Detalle de gastos',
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

      <CategorysDetailsTable query={query} month={month} year={year} backHref={backHref} />
    </main>
  )
}
