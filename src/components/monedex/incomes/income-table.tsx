import { type JSX } from 'react'
import { DeleteIncome } from './income-buttons'
import SelectableIncomeCards from './selectable-income-cards'
import { fetchFilteredIncomes } from '@/actions/monedex/incomes/fetch-filtered-incomes'
import { Spinner } from '@/components/ui/spinner'
import { formatDateToLocal, getDayName } from '@/lib/helpers'

export default async function IncomesTable({
  query,
  currentPage,
  month,
  year,
  isAdmin
}: {
  query: string
  month: number
  year?: number
  currentPage: number
  isAdmin?: boolean
}): Promise<JSX.Element> {
  const currentYear = year || new Date().getFullYear()

  const incomes = await fetchFilteredIncomes(query, currentPage, month, currentYear)

  if (incomes.length === 0) {
    return (
      <Spinner name='ingresos' color='text-monedex-light' />
    )
  }

  return (
    <div className='w-full'>
      <div className='flow-root'>
        <div className='overflow-x-auto'>
          <div className='inline-block min-w-full align-middle'>
            <div className='overflow-hidden rounded-md bg-gray-50 p-2 md:pt-0'>
              <div className='md:hidden'>
                <SelectableIncomeCards
                  incomes={incomes.map((income) => ({
                    id: income.id,
                    name: income.name,
                    amount: income.amount,
                    method: income.method,
                    incomeDateIso: income.income_date.toISOString(),
                    categoryName: income.income_category.name,
                    userName: income.user.name
                  }))}
                  isAdmin={isAdmin}
                />
              </div>
              <table className='hidden min-w-full rounded-md text-gray-900 md:table'>
                <thead className='rounded-md bg-gray-50 text-left text-sm font-normal'>
                  <tr>
                    <th scope='col' className='px-4 py-5 font-medium sm:pl-6'>
                      Gasto
                    </th>
                    <th scope='col' className='px-3 py-5 font-medium'>
                      Cantidad
                    </th>
                    <th scope='col' className='px-3 py-5 font-medium'>
                      Método
                    </th>
                    <th scope='col' className='px-3 py-5 font-medium'>
                      Categoría
                    </th>
                    <th scope='col' className='px-4 py-5 font-medium'>
                      Fecha
                    </th>
                  </tr>
                </thead>

                <tbody className='divide-y divide-gray-200 text-gray-900'>
                  {incomes.map((income) => (
                    <tr key={income.id} className='group'>
                      <td className='whitespace-nowrap py-5 pl-4 pr-3 text-sm text-black group-first-of-type:rounded-md group-last-of-type:rounded-md sm:pl-6'>
                        <div className='flex items-center gap-3'>
                          <p>{income.name}</p>
                        </div>
                      </td>
                      <td className='whitespace-nowrap px-4 py-5 text-sm'>
                        {income.amount}
                      </td>
                      <td className='whitespace-nowrap px-4 py-5 text-sm'>
                        {income.method}
                      </td>
                      <td className='whitespace-nowrap px-4 py-5 text-sm'>
                        {income.income_category.name}
                      </td>
                      <td className='whitespace-nowrap px-4 py-5 text-sm group-first-of-type:rounded-md group-last-of-type:rounded-md'>
                        <div>
                          {formatDateToLocal(
                            income.income_date.toISOString(),
                            'es-Mx'
                          )}
                          <p className='text-xs text-gray-500'>{getDayName(income.income_date.toISOString())}</p>
                        </div>
                      </td>
                      <td>
                        <div className='flex justify-end gap-2'>
                          {isAdmin && <DeleteIncome id={income.id} />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div >
    </div >
  )
}
