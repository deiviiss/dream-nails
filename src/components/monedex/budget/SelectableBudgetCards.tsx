'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { FiEdit2, FiList, FiTrash2 } from 'react-icons/fi'
import { deleteBudgetCategory } from '@/actions/monedex/budget/delete-budget-category'
import { type BudgetCategoryInitialData } from '@/components/monedex/budget/BudgetCategoryForm'
import { BudgetModal } from '@/components/monedex/budget/BudgetModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSelectableIds } from '@/hooks/useSelectableIds'
import { formatCurrency } from '@/lib/helpers'
import { cn } from '@/lib/utils'

interface BudgetCategoryItem {
  id: number
  name: string
  budgetAmount: number
  paidAmount: number
  difference: number
  differencePercentage: number
  expenseCategoryId: number
  expenseCategoryName?: string
}

type BudgetSortKey = 'over-first' | 'ok-first' | 'budget-desc' | 'paid-desc' | 'name-asc'
type BudgetStatusKey = 'all' | 'over' | 'fast' | 'ok' | 'done'

function formatMXN(value: number): string {
  const abs = Math.abs(value)
  const parts = abs.toFixed(2).split('.')
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const sign = value < 0 ? '-' : ''
  return `${sign}MXN ${intFormatted},${parts[1]}`
}

export default function SelectableBudgetCards({
  categories,
  daysRemaining = 0,
  monthProgressPct = 100,
  month,
  year
}: {
  categories: BudgetCategoryItem[]
  field?: 'budgetAmount' | 'paidAmount' | 'difference'
  daysRemaining?: number
  monthProgressPct?: number
  month?: number
  year?: number
}) {
  const router = useRouter()
  const activeMonth = month ?? new Date().getMonth() + 1
  const activeYear = year ?? new Date().getFullYear()
  const [sortBy, setSortBy] = useState<BudgetSortKey>('over-first')
  const [statusFilter, setStatusFilter] = useState<BudgetStatusKey>('all')
  const [budgetToEdit, setBudgetToEdit] = useState<BudgetCategoryInitialData | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { selectedIds, selectedCount, toggle, clear, isSelected } = useSelectableIds()

  const selectedTotals = useMemo(() => {
    const selected = categories.filter((c) => selectedIds.has(c.id))
    return selected.reduce(
      (acc, c) => ({
        budget: acc.budget + c.budgetAmount,
        paid: acc.paid + c.paidAmount,
        difference: acc.difference + (c.paidAmount - c.budgetAmount)
      }),
      { budget: 0, paid: 0, difference: 0 }
    )
  }, [categories, selectedIds])

  const sortedCategories = useMemo(() => {
    const list = [...categories]
    switch (sortBy) {
      case 'ok-first':
        return list.sort((a, b) => b.difference - a.difference)
      case 'budget-desc':
        return list.sort((a, b) => b.budgetAmount - a.budgetAmount)
      case 'paid-desc':
        return list.sort((a, b) => b.paidAmount - a.paidAmount)
      case 'name-asc':
        return list.sort((a, b) => a.name.localeCompare(b.name))
      default:
        return list.sort((a, b) => a.difference - b.difference)
    }
  }, [categories, sortBy])

  const getStatus = (
    cat: BudgetCategoryItem
  ): {
    key: Exclude<BudgetStatusKey, 'all'>
    label: string
    variant: 'default' | 'secondary' | 'destructive'
    className?: string
  } => {
    if (cat.difference < 0) {
      return { key: 'over', label: 'Rebasado', variant: 'destructive' }
    }
    if (cat.difference === 0 && cat.budgetAmount > 0) {
      return {
        key: 'done',
        label: 'Completado',
        variant: 'secondary',
        className: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
      }
    }
    const spentPct = cat.budgetAmount > 0 ? (cat.paidAmount / cat.budgetAmount) * 100 : 0
    if (daysRemaining > 0 && spentPct > monthProgressPct + 10) {
      return {
        key: 'fast',
        label: 'Acelerado',
        variant: 'secondary',
        className: 'bg-amber-100 text-amber-800 hover:bg-amber-100'
      }
    }
    return { key: 'ok', label: 'En meta', variant: 'secondary' }
  }

  const statusCounts = useMemo(() => {
    const counts = { all: categories.length, over: 0, fast: 0, ok: 0, done: 0 }
    for (const cat of categories) {
      const status = getStatus(cat)
      counts[status.key] += 1
    }
    return counts
  }, [categories, daysRemaining, monthProgressPct])

  const filteredCategories = useMemo(() => {
    if (statusFilter === 'all') return sortedCategories
    return sortedCategories.filter((cat) => getStatus(cat).key === statusFilter)
  }, [sortedCategories, statusFilter, daysRemaining, monthProgressPct])

  const openEditModal = (cat: BudgetCategoryItem): void => {
    setBudgetToEdit({
      id: cat.id,
      name: cat.name,
      amount: cat.budgetAmount,
      expense_category_id: cat.expenseCategoryId
    })
  }

  const handleDelete = async (id: number): Promise<void> => {
    if (!confirm('¿Está seguro de que desea eliminar esta categoría de presupuesto?')) {
      return
    }

    setIsSubmitting(true)
    try {
      const result = await deleteBudgetCategory(id)
      if (result.ok) {
        toast.success('Categoría eliminada correctamente')
        router.refresh()
      } else {
        toast.error(result.message || 'Error al eliminar la categoría')
      }
    } catch {
      toast.error('Error inesperado al eliminar la categoría')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="min-w-0">
      <CardHeader className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <CardTitle className="text-base sm:text-lg">
          Presupuesto vs. Gasto real mensual
        </CardTitle>
        <select
          aria-label="Ordenar categorías de presupuesto"
          value={sortBy}
          onChange={(e) => { setSortBy(e.target.value as BudgetSortKey) }}
          className="rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium w-full sm:w-auto"
        >
          <option value="over-first">Rebasados primero</option>
          <option value="ok-first">En meta primero</option>
          <option value="budget-desc">Mayor meta mensual</option>
          <option value="paid-desc">Mayor gasto real</option>
          <option value="name-asc">Nombre (A–Z)</option>
        </select>
      </CardHeader>

      <CardContent className='p-3 space-y-3'>
        {/* Status filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'all', label: `Todos (${statusCounts.all})` },
              { key: 'over', label: `Rebasado (${statusCounts.over})` },
              { key: 'fast', label: `Acelerado (${statusCounts.fast})` },
              { key: 'ok', label: `En meta (${statusCounts.ok})` },
              { key: 'done', label: `Completado (${statusCounts.done})` }
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => { setStatusFilter(pill.key) }}
              className={cn(
                'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                statusFilter === pill.key
                  ? 'bg-monedex-primary text-white border-monedex-primary'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Vista móvil en tarjetas limpias */}
        <div className="space-y-3 sm:hidden">
          {filteredCategories.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No hay presupuestos con este estado.
            </p>
          )}
          {filteredCategories.map((cat) => {
            const status = getStatus(cat)
            const isOver = cat.difference < 0
            const rawPct = cat.budgetAmount > 0 ? Math.round((cat.paidAmount / cat.budgetAmount) * 100) : 0
            const barPct = Math.min(rawPct, 100)
            const barColor = isOver
              ? 'bg-rose-500'
              : status.key === 'fast'
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
            const selected = isSelected(cat.id)

            return (
              <div
                key={`${cat.id}-mobile`}
                onClick={() => { toggle(cat.id) }}
                className={cn(
                  'rounded-xl border border-slate-200 bg-white p-4 space-y-3 cursor-pointer transition-colors shadow-sm',
                  selected && 'ring-2 ring-blue-500 bg-blue-50/40'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-slate-900 truncate">{cat.name}</p>
                    {cat.expenseCategoryName && (
                      <p className="text-xs text-muted-foreground truncate">
                        {cat.expenseCategoryName}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => { e.stopPropagation() }}>
                    <Badge variant={status.variant} className={status.className}>{status.label}</Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      asChild
                      className="h-7 w-7 p-0 text-slate-600"
                    >
                      <Link
                        href={`/monedex/categories/expenses?query=${cat.expenseCategoryId}&month=${activeMonth}&year=${activeYear}`}
                        aria-label={`Ver gastos de ${cat.name}`}
                        title="Ver gastos"
                      >
                        <FiList className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isSubmitting}
                      onClick={() => { openEditModal(cat) }}
                      className="h-7 w-7 p-0 text-blue-600"
                      aria-label="Editar presupuesto"
                    >
                      <FiEdit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isSubmitting}
                      onClick={() => { void handleDelete(cat.id) }}
                      className="h-7 w-7 p-0 text-rose-600"
                      aria-label="Eliminar presupuesto"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 tabular-nums">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Presupuesto</p>
                    <p className="text-sm font-bold text-slate-900">{formatCurrency(cat.budgetAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Gastado</p>
                    <p className="text-sm font-bold text-rose-600">{formatCurrency(cat.paidAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-muted-foreground">{isOver ? 'Excedido' : 'Restante'}</p>
                    <p className={cn('text-sm font-bold', isOver ? 'text-rose-600' : 'text-emerald-600')}>
                      {isOver ? '-' : ''}{formatCurrency(Math.abs(cat.difference))}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={cn('h-full transition-all', barColor)}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span>{rawPct}% usado</span>
                    <span>
                      {isOver
                        ? 'Límite superado'
                        : status.key === 'done'
                          ? 'Cubierto al 100%'
                          : daysRemaining > 0
                            ? `Quedan ${formatCurrency(dailyAllowance)}/día`
                            : `${Math.max(0, 100 - rawPct)}% disponible`}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Vista escritorio en tabla */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground uppercase">
                <th className="py-2 w-8 text-left" />
                <th className="py-2 text-left">Presupuesto</th>
                <th className="py-2 text-right">Meta mensual</th>
                <th className="py-2 text-right">Gasto real</th>
                <th className="py-2 text-right">Diferencia</th>
                {daysRemaining > 0 && <th className="py-2 text-right">Ritmo / día</th>}
                <th className="py-2 text-left pl-3">Estado</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.length === 0 && (
                <tr>
                  <td colSpan={daysRemaining > 0 ? 8 : 7} className="py-6 text-center text-sm text-muted-foreground">
                    No hay presupuestos con este estado.
                  </td>
                </tr>
              )}
              {filteredCategories.map((cat) => {
                const status = getStatus(cat)
                const diffDisplay = cat.paidAmount - cat.budgetAmount
                const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
                const selected = isSelected(cat.id)

                return (
                  <tr
                    key={cat.id}
                    onClick={() => { toggle(cat.id) }}
                    className={cn(
                      'border-b last:border-b-0 cursor-pointer transition-colors',
                      selected ? 'bg-blue-50/70' : 'hover:bg-muted/40'
                    )}
                  >
                    <td className="py-2 pr-2" onClick={(e) => { e.stopPropagation() }}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => { toggle(cat.id) }}
                        aria-label={`Seleccionar ${cat.name}`}
                        className="h-4 w-4 rounded border-gray-300 accent-blue-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-2 font-medium">
                      {cat.name}
                      {cat.expenseCategoryName && (
                        <p className="text-xs font-normal text-muted-foreground truncate">
                          {cat.expenseCategoryName}
                        </p>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {formatMXN(cat.budgetAmount)}
                    </td>
                    <td className="py-2 text-right tabular-nums font-medium">{formatMXN(cat.paidAmount)}</td>
                    <td className={cn('py-2 text-right tabular-nums font-semibold', diffDisplay > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                      {diffDisplay > 0 ? '+' : ''}{formatMXN(diffDisplay)}
                    </td>
                    {daysRemaining > 0 && (
                      <td className="py-2 text-right tabular-nums text-xs text-muted-foreground">
                        {cat.difference > 0 ? `${formatMXN(dailyAllowance)}/d` : '-'}
                      </td>
                    )}
                    <td className="py-2 pl-3">
                      <Badge variant={status.variant} className={status.className}>{status.label}</Badge>
                    </td>
                    <td className="py-2 text-right" onClick={(e) => { e.stopPropagation() }}>
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          asChild
                          className="h-8 w-8 p-0 text-slate-600 hover:bg-slate-100"
                        >
                          <Link
                            href={`/monedex/categories/expenses?query=${cat.expenseCategoryId}&month=${activeMonth}&year=${activeYear}`}
                            aria-label={`Ver gastos de ${cat.name}`}
                            title="Ver gastos"
                          >
                            <FiList className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isSubmitting}
                          onClick={() => { openEditModal(cat) }}
                          className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                          aria-label="Editar presupuesto"
                        >
                          <FiEdit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isSubmitting}
                          onClick={() => { void handleDelete(cat.id) }}
                          className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50"
                          aria-label="Eliminar presupuesto"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>

      {selectedCount > 0 && (
        <div className="fixed bottom-20 md:bottom-0 left-4 z-10 mb-4 max-w-[calc(100vw-6.5rem)] sm:max-w-md rounded-md bg-blue-50 p-4 border border-blue-200 shadow-md">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-blue-900">
                {selectedCount} {selectedCount === 1 ? 'categoría seleccionada' : 'categorías seleccionadas'}
              </p>
              <p className={cn('text-lg font-bold tabular-nums', selectedTotals.difference > 0 ? 'text-rose-600' : 'text-blue-900')}>
                {selectedTotals.difference > 0 ? '+' : ''}{formatCurrency(selectedTotals.difference)}
              </p>
              <p className="text-xs text-blue-800/80 tabular-nums">
                Meta: {formatCurrency(selectedTotals.budget)} · Real: {formatCurrency(selectedTotals.paid)}
              </p>
            </div>
            <button
              type="button"
              onClick={clear}
              className="text-xs text-blue-600 hover:text-blue-800 underline shrink-0"
            >
              Limpiar selección
            </button>
          </div>
        </div>
      )}
      <BudgetModal
        open={budgetToEdit !== null}
        onOpenChange={(open) => {
          if (!open) setBudgetToEdit(null)
        }}
        budgetToEdit={budgetToEdit}
      />
    </Card>
  )
}
