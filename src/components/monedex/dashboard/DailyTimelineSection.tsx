'use client'

import {
  ArrowDownLeft,
  ArrowUpRight,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
  Wallet as WalletIcon,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
import toast from 'react-hot-toast'
import { deleteIncomeById } from '@/actions/monedex/incomes/delete-income-by-id'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  type TransactionFilterType,
  type UnifiedTransaction
} from '@/interfaces/transaction.interface'
import { deleteExpense } from '@/lib/actions'
import { formatCurrency } from '@/lib/helpers'
import { calculatePeriodSummary, groupTransactionsByDay } from '@/lib/timeline-utils'
import { cn } from '@/lib/utils'

interface WalletOption {
  id: number
  name: string
}

interface DailyTimelineSectionProps {
  transactions: UnifiedTransaction[]
  wallets: WalletOption[]
  selectedWalletId: number | null
  onSelectWallet: (walletId: number | null) => void
  isAdmin: boolean
}

const CATEGORY_TINTS = [
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
  'bg-teal-100 text-teal-700'
] as const

const FILTER_OPTIONS: ReadonlyArray<{ value: TransactionFilterType, label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'EXPENSE', label: 'Gastos' },
  { value: 'INCOME', label: 'Ingresos' }
]

const INITIAL_DAYS_COUNT = 7
const DAYS_STEP = 7

function getCategoryTint(categoryId: number): string {
  const index = Math.abs(categoryId) % CATEGORY_TINTS.length
  return CATEGORY_TINTS[index] ?? CATEGORY_TINTS[0]
}

export function DailyTimelineSection({
  transactions,
  wallets,
  selectedWalletId,
  onSelectWallet,
  isAdmin
}: DailyTimelineSectionProps): JSX.Element {
  const router = useRouter()
  const [typeFilter, setTypeFilter] = useState<TransactionFilterType>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [visibleDaysCount, setVisibleDaysCount] = useState(INITIAL_DAYS_COUNT)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set())
  const [txToDelete, setTxToDelete] = useState<UnifiedTransaction | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  const toggleSelection = (key: string): void => {
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const walletAndSearchFiltered = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    return transactions.filter((tx) => {
      if (selectedWalletId !== null && tx.wallet.id !== selectedWalletId) {
        return false
      }
      if (!normalizedQuery) {
        return true
      }

      return (
        tx.name.toLowerCase().includes(normalizedQuery) ||
        tx.category.name.toLowerCase().includes(normalizedQuery) ||
        tx.wallet.name.toLowerCase().includes(normalizedQuery) ||
        (tx.placeName ? tx.placeName.toLowerCase().includes(normalizedQuery) : false)
      )
    })
  }, [transactions, selectedWalletId, searchQuery])

  const summary = useMemo(
    () => calculatePeriodSummary(walletAndSearchFiltered),
    [walletAndSearchFiltered]
  )

  const visibleTransactions = useMemo(() => {
    if (typeFilter === 'ALL') {
      return walletAndSearchFiltered
    }
    return walletAndSearchFiltered.filter((tx) => tx.type === typeFilter)
  }, [walletAndSearchFiltered, typeFilter])

  const dayGroups = useMemo(
    () => groupTransactionsByDay(visibleTransactions),
    [visibleTransactions]
  )

  useEffect(() => {
    setVisibleDaysCount(INITIAL_DAYS_COUNT)
    setSelectedKeys(new Set())
  }, [selectedWalletId, typeFilter, searchQuery, transactions])

  const selectedSummary = useMemo(() => {
    let count = 0
    let incomeTotal = 0
    let expenseTotal = 0

    for (const tx of visibleTransactions) {
      const key = `${tx.type}-${tx.id}`
      if (!selectedKeys.has(key)) continue
      count += 1
      if (tx.type === 'INCOME') {
        incomeTotal += tx.amount
      } else {
        expenseTotal += tx.amount
      }
    }

    return {
      count,
      incomeTotal,
      expenseTotal,
      netTotal: incomeTotal - expenseTotal
    }
  }, [visibleTransactions, selectedKeys])

  const visibleDayGroups = useMemo(
    () => dayGroups.slice(0, visibleDaysCount),
    [dayGroups, visibleDaysCount]
  )
  const remainingDaysCount = Math.max(0, dayGroups.length - visibleDayGroups.length)

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || remainingDaysCount === 0) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleDaysCount((prev) => prev + DAYS_STEP)
        }
      },
      { rootMargin: '200px' }
    )

    observer.observe(sentinel)
    return () => {
      observer.disconnect()
    }
  }, [remainingDaysCount])

  const totalVolume = summary.totalIncome + summary.totalExpense
  const incomePercent = totalVolume > 0 ? Math.round((summary.totalIncome / totalVolume) * 100) : 50
  const expensePercent = totalVolume > 0 ? 100 - incomePercent : 50
  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) ?? null

  const handleConfirmDelete = async (): Promise<void> => {
    if (!txToDelete) return
    setIsDeleting(true)
    try {
      if (txToDelete.type === 'EXPENSE') {
        await deleteExpense(txToDelete.id)
        toast.success('Gasto eliminado correctamente')
      } else {
        const res = await deleteIncomeById(txToDelete.id)
        if (!res.ok) {
          toast.error(res.message)
          return
        }
        toast.success('Ingreso eliminado correctamente')
      }
      setTxToDelete(null)
      router.refresh()
    } catch {
      toast.error('No se pudo eliminar el movimiento')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <section className="mt-4 space-y-4">
      {/* Top Summary Card */}
      <Card className="border rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <WalletIcon className="w-5 h-5 text-monedex-tertiary" />
                <span>Actividad del periodo</span>
              </CardTitle>
              {selectedWallet && (
                <button
                  type="button"
                  onClick={() => { onSelectWallet(null) }}
                  className="inline-flex items-center gap-1 rounded-full bg-monedex-tertiary/15 text-monedex-tertiary px-2.5 py-0.5 text-xs font-medium hover:bg-monedex-tertiary/25 transition-colors"
                >
                  <span>{selectedWallet.name}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 w-fit">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => { setTypeFilter(option.value) }}
                  className={cn(
                    'px-3 py-1 text-xs sm:text-sm font-medium rounded-md transition-colors',
                    typeFilter === option.value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border bg-emerald-50/60 p-3">
              <p className="text-xs font-medium text-emerald-700">Ingresos totales</p>
              <p className="text-xl font-bold text-emerald-600 mt-1">
                +{formatCurrency(summary.totalIncome)}
              </p>
            </div>

            <div className="rounded-lg border bg-rose-50/60 p-3">
              <p className="text-xs font-medium text-rose-700">Gastos totales</p>
              <p className="text-xl font-bold text-rose-600 mt-1">
                -{formatCurrency(summary.totalExpense)}
              </p>
            </div>

            <div className="rounded-lg border bg-slate-50 p-3">
              <p className="text-xs font-medium text-muted-foreground">Flujo neto</p>
              <p
                className={cn(
                  'text-2xl font-bold mt-1',
                  summary.netFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
                )}
              >
                {summary.netFlow >= 0 ? '+' : '-'}
                {formatCurrency(Math.abs(summary.netFlow))}
              </p>
            </div>
          </div>

          {/* Proportional Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Ingresos ({totalVolume > 0 ? incomePercent : 0}%)</span>
              <span>Gastos ({totalVolume > 0 ? expensePercent : 0}%)</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
              {totalVolume > 0
                ? (
                  <>
                    <div
                      className="bg-emerald-500 transition-all duration-300"
                      style={{ width: `${incomePercent}%` }}
                    />
                    <div
                      className="bg-rose-500 transition-all duration-300"
                      style={{ width: `${expensePercent}%` }}
                    />
                  </>
                  )
                : (
                  <div className="w-full bg-slate-200" />
                  )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Bar Outside Summary Card (Option 3) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value) }}
            placeholder="Buscar por concepto o categoría..."
            className="pl-9 pr-8 h-9 text-sm bg-white text-slate-900 border-slate-200 shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery('') }}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <span className="text-xs text-white/80 hidden sm:inline">
          {dayGroups.length} {dayGroups.length === 1 ? 'día' : 'días'} con movimientos
        </span>
      </div>

      {/* Daily Timeline Groups */}
      {visibleDayGroups.length === 0
        ? (
          <Card className="border rounded-xl">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No hay movimientos que coincidan con los filtros seleccionados en este periodo.
            </CardContent>
          </Card>
          )
        : (
          <div className="space-y-4">
            {visibleDayGroups.map((group) => {
              const isDayPositive = group.netSubtotal >= 0
              return (
                <Card key={group.dayKey} className="border rounded-xl overflow-hidden shadow-sm">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b">
                    <span className="text-sm font-semibold text-slate-800">
                      {group.label}
                    </span>
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        isDayPositive ? 'text-emerald-600' : 'text-rose-600'
                      )}
                    >
                      {isDayPositive ? '+' : '-'}
                      {formatCurrency(Math.abs(group.netSubtotal))}
                    </span>
                  </div>

                  <div className="divide-y">
                    {group.items.map((tx) => {
                      const isIncome = tx.type === 'INCOME'
                      const txKey = `${tx.type}-${tx.id}`
                      const isSelected = selectedKeys.has(txKey)
                      const editHref = isIncome
                        ? `/monedex/incomes/${tx.id}`
                        : `/monedex/expenses/${tx.id}/edit`

                      return (
                        <div
                          key={txKey}
                          role="button"
                          tabIndex={0}
                          onClick={() => { toggleSelection(txKey) }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              toggleSelection(txKey)
                            }
                          }}
                          className={cn(
                            'flex items-center justify-between gap-3 px-4 py-3 transition-colors cursor-pointer select-none',
                            isSelected
                              ? 'bg-blue-50 border-l-4 border-l-blue-500 pl-3'
                              : 'hover:bg-slate-50/70'
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={cn(
                                'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                                getCategoryTint(tx.category.id)
                              )}
                            >
                              {isIncome
                                ? <ArrowDownLeft className="w-5 h-5" />
                                : <ArrowUpRight className="w-5 h-5" />}
                            </div>

                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {tx.name}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {tx.category.name} · {tx.wallet.name}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-2 shrink-0"
                            onClick={(e) => { e.stopPropagation() }}
                          >
                            <span
                              className={cn(
                                'text-sm font-semibold tabular-nums',
                                isIncome ? 'text-emerald-600' : 'text-rose-600'
                              )}
                            >
                              {isIncome ? '+' : '-'}
                              {formatCurrency(tx.amount)}
                            </span>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground"
                                  aria-label={`Acciones para ${tx.name}`}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link href={editHref} className="flex items-center gap-2 cursor-pointer">
                                    <Pencil className="w-4 h-4" />
                                    <span>Editar</span>
                                  </Link>
                                </DropdownMenuItem>
                                {isAdmin && (
                                  <DropdownMenuItem
                                    onSelect={() => { setTxToDelete(tx) }}
                                    className="text-rose-600 focus:text-rose-600 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    <span>Eliminar</span>
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </Card>
              )
            })}
            {remainingDaysCount > 0
              ? (
                <div ref={loadMoreRef} className="flex justify-center pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setVisibleDaysCount((prev) => prev + DAYS_STEP) }}
                    className="bg-white text-slate-800 hover:bg-slate-100"
                  >
                    Mostrar más días (quedan {remainingDaysCount})
                  </Button>
                </div>
                )
              : dayGroups.length > INITIAL_DAYS_COUNT && (
                <p className="text-center text-xs text-white/70 pt-1">
                  Mostrando todo el mes ({dayGroups.length} días)
                </p>
              )}
          </div>
          )}

      {/* Floating Selection Summary Bar */}
      {selectedSummary.count > 0 && (
        <div className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:min-w-[300px] z-30 rounded-md bg-blue-50 p-4 border border-blue-200 shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-blue-900">
                {selectedSummary.count}{' '}
                {selectedSummary.count === 1
                  ? 'movimiento seleccionado'
                  : 'movimientos seleccionados'}
              </p>
              <p
                className={cn(
                  'text-lg font-bold tabular-nums',
                  selectedSummary.netTotal >= 0 ? 'text-emerald-700' : 'text-rose-700'
                )}
              >
                {selectedSummary.netTotal >= 0 ? '+' : '-'}
                {formatCurrency(Math.abs(selectedSummary.netTotal))}
              </p>
              {selectedSummary.incomeTotal > 0 && selectedSummary.expenseTotal > 0 && (
                <p className="text-xs text-blue-800 tabular-nums mt-0.5">
                  <span className="text-emerald-700">+{formatCurrency(selectedSummary.incomeTotal)}</span>
                  {' · '}
                  <span className="text-rose-700">-{formatCurrency(selectedSummary.expenseTotal)}</span>
                </p>
              )}
            </div>
            <Button
              variant="link"
              onClick={() => { setSelectedKeys(new Set()) }}
              className="text-xs text-blue-600 hover:text-blue-800 underline shrink-0 px-0"
            >
              Limpiar selección
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={txToDelete !== null} onOpenChange={(open) => { if (!open) setTxToDelete(null) }}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[420px] rounded-2xl border-slate-200 p-6 shadow-xl">
          <DialogHeader className="text-start">
            <DialogTitle>
              ¿Eliminar {txToDelete?.type === 'INCOME' ? 'ingreso' : 'gasto'}?
            </DialogTitle>
            <DialogDescription>
              Esta acción eliminará &ldquo;{txToDelete?.name}&rdquo; por{' '}
              {txToDelete ? formatCurrency(txToDelete.amount) : ''} y actualizará el balance de su wallet.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => { setTxToDelete(null) }}
              disabled={isDeleting}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => { void handleConfirmDelete() }}
              disabled={isDeleting}
              className="rounded-xl"
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
