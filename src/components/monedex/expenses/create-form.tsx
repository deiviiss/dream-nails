'use client'

import { evaluate } from 'mathjs'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type JSX } from 'react';
import { useFormState } from 'react-dom'
import toast from 'react-hot-toast'
import { FaDollarSign } from 'react-icons/fa'
import { IoWalletOutline } from 'react-icons/io5'
import { MdOutlineLocalGroceryStore, MdCalendarMonth } from 'react-icons/md'
import { TbCategory } from 'react-icons/tb'
import { ButtonBack } from '@/components/monedex/button-back'
import { ButtonSaved } from '@/components/monedex/button-saved'
import { Calculator } from '@/components/ui/calculator'
import { type Category } from '@/interfaces/Category'
import { type StateExpense } from '@/interfaces/Expense'
import { type WalletOption } from '@/interfaces/wallet.interface'
import { createExpense } from '@/lib/actions'
import { getBudgetCategoryStatus } from '@/lib/budget-status'
import { formatCurrency } from '@/lib/helpers'

/** Returns the appropriate icon based on wallet type */
// function WalletTypeIcon({ type }: { type: WalletOption['type'] }) {
//   if (type === 'cash') return <BsCashStack className='h-4 w-4 inline ml-1' />
//   return <FaRegCreditCard className='h-4 w-4 inline ml-1' />
// }

export interface FormBudgetCategory {
  expenseCategoryId: number
  name: string
  budgetAmount: number
  paidAmount: number
}

export default function Form({
  categories,
  wallets,
  budgetCategories = []
}: {
  categories: Category[]
  wallets: WalletOption[]
  budgetCategories?: FormBudgetCategory[]
}): JSX.Element {
  const router = useRouter()
  const initialState: StateExpense = { ok: false, message: null, errors: {} }
  const [state, dispatch] = useFormState(createExpense, initialState)

  const currentDate = new Date().toISOString().split('T')[0]

  const [amountValue, setAmountValue] = useState('')
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false)
  const [selectedWallet, setSelectedWallet] = useState<WalletOption | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState('')

  const handleWalletChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const wallet = wallets.find(w => w.id === Number(e.target.value)) ?? null
    setSelectedWallet(wallet)
  }

  useEffect(() => {
    if (!state.ok) return

    const alert = state.budgetAlert
    if (alert) {
      if (alert.status === 'exceeded') {
        toast.error(
          `Gasto guardado. Excediste ${alert.categoryName} por ${formatCurrency(Math.abs(alert.difference))}`,
          { duration: 5000 }
        )
      } else if (alert.status === 'warning') {
        toast(
          `Gasto guardado. Llevas ${alert.spentPct.toFixed(0)}% de tu presupuesto en ${alert.categoryName} (${formatCurrency(alert.difference)} disponibles)`,
          { icon: '⚠️', duration: 5000 }
        )
      } else if (alert.status === 'unbudgeted') {
        toast(
          `Gasto guardado. "${alert.categoryName}" no tiene presupuesto asignado este mes`,
          { icon: 'ℹ️', duration: 4000 }
        )
      } else {
        toast.success('Gasto creado correctamente')
      }
    } else {
      toast.success('Gasto creado correctamente')
    }

    router.push('/monedex/expenses')
    router.refresh()
  }, [state, router])

  const parsedAmount = useMemo(() => {
    if (!amountValue.trim()) return 0
    try {
      const result = evaluate(amountValue)
      return typeof result === 'number' && isFinite(result) && result > 0 ? result : 0
    } catch {
      return 0
    }
  }, [amountValue])

  const budgetPreview = useMemo(() => {
    if (!selectedCategoryId) return null
    const categoryIdNum = Number(selectedCategoryId)
    const budget = budgetCategories.find(b => b.expenseCategoryId === categoryIdNum)

    if (!budget) {
      return { isUnbudgeted: true as const }
    }

    const currentStatus = getBudgetCategoryStatus(budget.budgetAmount, budget.paidAmount)
    const projectedPaid = budget.paidAmount + parsedAmount
    const projectedStatus = getBudgetCategoryStatus(budget.budgetAmount, projectedPaid)

    return {
      isUnbudgeted: false as const,
      name: budget.name,
      budgetAmount: budget.budgetAmount,
      paidAmount: budget.paidAmount,
      currentRemaining: currentStatus.difference,
      projectedPaid,
      projectedStatus
    }
  }, [selectedCategoryId, budgetCategories, parsedAmount])

  return (
    <form action={dispatch}>
      <div className='rounded-md bg-gray-50 p-4 md:p-6 max-w-2xl w-full mx-auto'>

        {/* Name */}
        <div className='mb-4'>
          <label htmlFor='name' className='mb-2 block text-sm font-medium'>
            Escribe el nombre del gasto
          </label>
          <div className='relative mt-2 rounded-md'>
            <div className='relative'>
              <input
                id='name'
                name='name'
                type='text'
                placeholder='Ingresa el gasto'
                className='peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500'
                aria-describedby='name-error'
              />
              <MdOutlineLocalGroceryStore className='pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900' />
            </div>
          </div>
          <div id='name-error' aria-live='polite' aria-atomic='true'>
            {state.errors?.name &&
              state.errors.name.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>{error}</p>
              ))}
          </div>
        </div>

        {/* Amount */}
        <div className='mb-4'>
          <label htmlFor='amount' className='mb-2 block text-sm font-medium'>
            Elige una cantidad
          </label>
          <div className='relative mt-2 rounded-md'>
            <div className='relative'>
              {/* Mobile input: readOnly, opens calculator */}
              <input
                id="amount-mobile"
                name="amount"
                type="text"
                readOnly
                value={amountValue}
                placeholder="Ingresa la cantidad"
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500 cursor-pointer bg-white md:hidden"
                aria-describedby="amount-error"
                onClick={() => { setIsCalculatorOpen(true) }}
              />
              {/* Desktop input: editable, supports expressions */}
              <input
                id="amount"
                name="amount"
                type="text"
                value={amountValue}
                placeholder="Ingresa la cantidad (ej: 100+50)"
                className="peer w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500 bg-white hidden md:block"
                aria-describedby="amount-error"
                onChange={(e) => {
                  const val = e.target.value
                  if (val === '' || /^[\d+\-*/.() ]*$/.test(val)) {
                    setAmountValue(val)
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    try {
                      const result = evaluate(e.currentTarget.value)
                      if (typeof result === 'number' && isFinite(result)) {
                        setAmountValue(Number(result.toFixed(2)).toString())
                      }
                    } catch { /* ignore */ }
                  }
                }}
                onBlur={(e) => {
                  try {
                    const result = evaluate(e.currentTarget.value)
                    if (typeof result === 'number' && isFinite(result)) {
                      setAmountValue(Number(result.toFixed(2)).toString())
                    }
                  } catch { /* ignore */ }
                }}
              />
              <FaDollarSign className='pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900 z-10' />
            </div>
          </div>
          <div id='amount-error' aria-live='polite' aria-atomic='true'>
            {state.errors?.amount &&
              state.errors.amount.map((error: string) => (
                <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
              ))}
          </div>
        </div>

        {/* Calculator bottom sheet - mobile only */}
        {isCalculatorOpen && (
          <>
            <div
              className='fixed inset-0 bg-black/30 z-40 md:hidden'
              onClick={() => { setIsCalculatorOpen(false) }}
            />
            <div className='fixed bottom-0 inset-x-0 h-[55vh] z-50 md:hidden'>
              <Calculator
                initialValue={amountValue}
                onClose={() => { setIsCalculatorOpen(false) }}
                onResult={(val) => {
                  setAmountValue(val.toString())
                  setIsCalculatorOpen(false)
                }}
              />
            </div>
          </>
        )}

        {/* Wallet selector — replaces hardcoded cash/debit radio buttons */}
        <div className='mb-4'>
          <label htmlFor='walletId' className='mb-2 block text-sm font-medium'>
            Selecciona una cartera
          </label>

          {/* Visual indicator of the selected wallet type */}
          {/* {selectedWallet && (
            <span className='mt-1 inline-flex items-center text-xs text-gray-500'>
              Tipo: {selectedWallet.type}
              <WalletTypeIcon type={selectedWallet.type} />
            </span>
          )} */}
          <div className='relative'>
            <select
              id='walletId'
              name='walletId'
              className='peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500'
              defaultValue=''
              aria-describedby='walletId-error'
              onChange={handleWalletChange}
            >
              <option value='' disabled>Selecciona una cartera</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
              ))}
            </select>
            <IoWalletOutline className='pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500' />
          </div>

          {/* Hidden field — sends the wallet type as method (derived from the selected wallet) */}
          <input type='hidden' name='method' value={selectedWallet?.type ?? ''} />

          <div id='walletId-error' aria-live='polite' aria-atomic='true'>
            {state.errors?.method &&
              state.errors.method.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>{error}</p>
              ))}
          </div>
        </div>

        {/* Category */}
        <div className='mb-4'>
          <label htmlFor='category' className='mb-2 block text-sm font-medium'>
            Elige una categoría
          </label>
          <div className='relative'>
            <select
              id='category'
              name='categoryId'
              className='peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500'
              value={selectedCategoryId}
              onChange={(e) => { setSelectedCategoryId(e.target.value) }}
              aria-describedby='category-error'
            >
              <option value='' disabled>Selecciona una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <TbCategory className='pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500' />
          </div>
          <div id='category-error' aria-live='polite' aria-atomic='true'>
            {state.errors?.categoryId &&
              state.errors.categoryId.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>{error}</p>
              ))}
          </div>

          {budgetPreview && (
            <div className='mt-3'>
              {budgetPreview.isUnbudgeted
                ? (
                  <div className='rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-700'>
                    Esta categoría no tiene presupuesto asignado para el mes actual.
                  </div>
                  )
                : (() => {
                    const { status, spentPct, difference } = budgetPreview.projectedStatus
                    const barPct = Math.min(spentPct, 100)
                    const styleByStatus = {
                      normal: {
                        box: 'border-emerald-200 bg-emerald-50 text-emerald-900',
                        bar: 'bg-emerald-500',
                        label: parsedAmount > 0
                          ? `Con este gasto quedarías en ${spentPct.toFixed(0)}% (${formatCurrency(difference)} disponibles)`
                          : `Disponible actual: ${formatCurrency(budgetPreview.currentRemaining)} de ${formatCurrency(budgetPreview.budgetAmount)}`
                      },
                      warning: {
                        box: 'border-amber-200 bg-amber-50 text-amber-900',
                        bar: 'bg-amber-500',
                        label: parsedAmount > 0
                          ? `Alerta: llegarías al ${spentPct.toFixed(0)}% del presupuesto (${formatCurrency(difference)} disponibles)`
                          : `Cerca del límite: ${spentPct.toFixed(0)}% usado (${formatCurrency(budgetPreview.currentRemaining)} disponibles)`
                      },
                      covered: {
                        box: 'border-sky-200 bg-sky-50 text-sky-900',
                        bar: 'bg-sky-500',
                        label: parsedAmount > 0
                          ? `Con este gasto cubres el 100% de ${budgetPreview.name}`
                          : `Presupuesto cubierto al 100% (${formatCurrency(budgetPreview.budgetAmount)})`
                      },
                      exceeded: {
                        box: 'border-rose-200 bg-rose-50 text-rose-900',
                        bar: 'bg-rose-500',
                        label: parsedAmount > 0
                          ? `Te excederías por ${formatCurrency(Math.abs(difference))} (${spentPct.toFixed(0)}%)`
                          : `Ya excedido por ${formatCurrency(Math.abs(budgetPreview.currentRemaining))}`
                      }
                    }[status]

                    return (
                      <div className={`rounded-md border px-3 py-2.5 text-xs space-y-1.5 ${styleByStatus.box}`}>
                        <div className='flex items-center justify-between gap-2 font-medium'>
                          <span>Presupuesto: {budgetPreview.name}</span>
                          <span className='tabular-nums'>
                            {formatCurrency(budgetPreview.projectedPaid)} / {formatCurrency(budgetPreview.budgetAmount)}
                          </span>
                        </div>
                        <div className='h-1.5 w-full overflow-hidden rounded-full bg-black/10'>
                          <div
                            className={`h-full transition-all duration-200 ${styleByStatus.bar}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <p className='font-medium'>{styleByStatus.label}</p>
                      </div>
                    )
                  })()}
            </div>
          )}
        </div>

        {/* Expense date */}
        <div className='mb-4'>
          <label htmlFor='expenseDate' className='mb-2 block text-sm font-medium'>
            Indica la fecha del gasto
          </label>
          <div className='relative mt-2 rounded-md'>
            <div className='relative'>
              <input
                id='expenseDate'
                name='expenseDate'
                type='date'
                placeholder='Ingresa la fecha'
                className='peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500'
                defaultValue={currentDate}
                aria-describedby='expenseDate-error'
              />
              <MdCalendarMonth className='pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900' />
            </div>
          </div>
          <div id='expenseDate-error' aria-live='polite' aria-atomic='true'>
            {state.errors?.expenseDate &&
              state.errors.expenseDate.map((error: string) => (
                <p className='mt-2 text-sm text-red-500' key={error}>{error}</p>
              ))}
          </div>
        </div>

        {/* With relation */}
        <div className='mb-4'>
          <div className='flex items-center gap-2'>
            <label htmlFor='withRelation' className='block text-sm font-medium'>
              Con relación:
            </label>
            <input
              id='withRelation'
              name='withRelation'
              type='checkbox'
              aria-describedby='withRelation-error'
            />
          </div>
        </div>

        {/* Global error message */}
        <div id='message-error' aria-live='polite' aria-atomic='true'>
          {!state.ok && state.message && (
            <p className='mt-2 text-sm text-red-500'>{state.message}</p>
          )}
        </div>

        {/* Action buttons */}
        <div className='mt-6 flex w-full justify-end text-left gap-4'>
          <ButtonBack variant='destructive' name='Cancelar' className='text-monedex-light' />
          <ButtonSaved
            className='text-monedex-light bg-monedex-tertiary hover:bg-monedex-tertiary/90'
            name='Agregar gasto'
          />
        </div>

      </div>
    </form>
  );
}
