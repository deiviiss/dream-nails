import { redirect } from 'next/navigation'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function SearchExpensesPage(props: {
  searchParams: SearchParams
}): Promise<never> {
  const searchParams = await props.searchParams
  const params = new URLSearchParams({ scope: 'all' })

  if (typeof searchParams.query === 'string' && searchParams.query.trim()) {
    params.set('query', searchParams.query.trim())
  }

  redirect(`/monedex/expenses?${params.toString()}`)
}
