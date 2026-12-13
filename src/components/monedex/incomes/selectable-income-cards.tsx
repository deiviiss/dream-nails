'use client'

import { useState, type JSX } from 'react'
import { DeleteIncome, UpdateIncome } from '@/components/monedex/incomes/income-buttons'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatMethod, getDayName } from '@/lib/helpers'

export interface SelectableIncomeItem {
  id: number
  name: string
  amount: number
  method: string
  incomeDateIso: string
  categoryName: string
  userName: string
}

export default function SelectableIncomeCards({
  incomes,
  isAdmin
}: {
  incomes: SelectableIncomeItem[]
  isAdmin?: boolean
}): JSX.Element {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set())

  const toggleSelection = (id: number): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const selectedIncomes = incomes.filter((income) => selectedIds.has(income.id))
  const totalSelected = selectedIncomes.length
  const totalAmount = selectedIncomes.reduce((sum, income) => sum + income.amount, 0)

  return (
    <div className="relative h-full overflow-y-auto">
      {/* Selection summary */}
      {totalSelected > 0 && (
        <div className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:min-w-[280px] z-30 rounded-md bg-blue-50 p-4 border border-blue-200 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-blue-900">
                {totalSelected} {totalSelected === 1 ? 'ingreso seleccionado' : 'ingresos seleccionados'}
              </p>
              <p className="text-lg font-bold text-blue-900">{formatCurrency(totalAmount)}</p>
            </div>
            <Button
              variant="link"
              onClick={() => { setSelectedIds(new Set()) }}
              className="text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Limpiar selección
            </Button>
          </div>
        </div>
      )}

      {/* Income cards */}
      {incomes.map((income) => {
        const isSelected = selectedIds.has(income.id)
        return (
          <div
            key={income.id}
            role="button"
            tabIndex={0}
            onClick={() => { toggleSelection(income.id) }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleSelection(income.id)
              }
            }}
            className={`mb-2 w-full rounded-md bg-monedex-light p-4 cursor-pointer transition-all select-none ${
              isSelected
                ? 'border-2 border-blue-500 bg-blue-50'
                : 'border border-gray-200 hover:border-gray-300'
            }`}
          >
            {/* title card */}
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h1 className={isSelected ? 'font-semibold' : ''}>{income.name}</h1>
                <h2 className={`text-sm ${isSelected ? 'text-blue-700 font-medium' : 'text-monedex-muted'}`}>
                  {formatCurrency(income.amount)}
                </h2>
              </div>

              {/* buttons delete - update */}
              <div className="flex justify-end gap-2" onClick={(e) => { e.stopPropagation() }}>
                <UpdateIncome id={income.id} />
                {isAdmin && <DeleteIncome id={income.id} />}
              </div>
            </div>

            {/* body card */}
            <div className="grid grid-cols-2 col-span-2 gap-2 border-b py-5">
              <div className="flex w-1/2 flex-col">
                <p className="text-xs">Fecha</p>
                <p className="font-medium">
                  {income.incomeDateIso.split('T')[0]}
                  <span className="block text-xs text-monedex-muted">
                    {getDayName(income.incomeDateIso)}
                  </span>
                </p>
              </div>

              <div className="flex w-1/2 flex-col">
                <p className="text-xs">Categoría</p>
                <p className="font-medium">{income.categoryName}</p>
              </div>

              <div className="flex w-1/2 flex-col">
                <p className="text-xs">Método</p>
                <p className="font-medium">{formatMethod(income.method)}</p>
              </div>
            </div>

            <div className="py-2">Creado por {income.userName}</div>
          </div>
        )
      })}
    </div>
  )
}
