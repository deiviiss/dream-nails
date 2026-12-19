import { type Metadata } from 'next'
import { Suspense, type JSX } from 'react'

import Breadcrumbs from '@/components/monedex/breadcrumbs'
import { CreateCategory } from '@/components/monedex/categories/buttons'
import CategoriesTable from '@/components/monedex/categories/table'
import Pagination from '@/components/monedex/pagination'
import Search from '@/components/monedex/search'

import { fetchCategoriesPages } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Categorías de gastos'
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function ExpensesPage(props: {
  searchParams: SearchParams
}): Promise<JSX.Element> {
  const searchParams = await props.searchParams

  const query = String(searchParams.query || '')

  const currentPage = Number(searchParams?.page) || 1

  const totalPages = await fetchCategoriesPages(query)

  return (
    <main className="space-y-4">
      <Breadcrumbs
        breadcrumbs={[{ label: 'Categorías', href: '/monedex/categories', active: true }]}
        className="mb-0"
      />
      <div className="flex items-center justify-between gap-2">
        <Search placeholder='Buscar categoría...' />
        <div className='hidden md:block'>
          <CreateCategory />
        </div>
      </div>

      <div className='flex flex-col gap-2'>

        <Suspense
          key={`${query}${currentPage}`}
          fallback={(
            <div className="flex min-h-[420px] w-full items-center justify-center rounded-md bg-white/10 text-sm text-white/70">
              Cargando categorías...
            </div>
          )}
        >
          <CategoriesTable query={query} currentPage={currentPage} />
        </Suspense>

        <div className="mt-5 flex w-full justify-center">
          <Pagination totalPages={totalPages} />
        </div>
      </div>
    </main>
  )
}
