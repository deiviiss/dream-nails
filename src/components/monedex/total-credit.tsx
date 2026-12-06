import { fetchCreditExpenses } from '@/lib/data'
import { formatCurrency } from '@/lib/helpers'

import type { JSX } from "react";

export default async function TotalCredit({
  month,
  year
}: {
  month: number
  year: number
}): Promise<JSX.Element> {
  const totalCredit = await fetchCreditExpenses(month, year)

  return (
    <div className='flex w-full py-2 text-white'>
      <h1>Crédito usado: {formatCurrency(totalCredit)}</h1>
    </div>
  )
}
