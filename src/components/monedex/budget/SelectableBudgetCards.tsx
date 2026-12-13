'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { FiCheck, FiEdit2, FiTrash2, FiX } from 'react-icons/fi'
import { createUpdateBudgetCategory } from '@/actions/monedex/budget/create-update-budget-category'
import { deleteBudgetCategory } from '@/actions/monedex/budget/delete-budget-category'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
  monthProgressPct = 100
}: {
  categories: BudgetCategoryItem[]
  field?: 'budgetAmount' | 'paidAmount' | 'difference'
  daysRemaining?: number
  monthProgressPct?: number
}) {
  const router = useRouter()
  const [sortBy, setSortBy] = useState<BudgetSortKey>('over-first')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editData, setEditData] = useState({ name: '', budgetAmount: '' })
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

  const getStatus = (cat: BudgetCategoryItem): { label: string, variant: 'default' | 'secondary' | 'destructive' } => {
    const isOver = cat.difference < 0
    if (isOver) return { label: 'Rebasado', variant: 'destructive' }
    const spentPct = cat.budgetAmount > 0 ? (cat.paidAmount / cat.budgetAmount) * 100 : 0
    if (daysRemaining > 0 && spentPct > monthProgressPct + 10) {
      return { label: 'Acelerado', variant: 'default' }
    }
    return { label: 'En meta', variant: 'secondary' }
  }

  const startEdit = (cat: BudgetCategoryItem): void => {
    setEditingId(cat.id)
    setEditData({
      name: cat.name,
      budgetAmount: cat.budgetAmount.toString()
    })
  }

  const cancelEdit = (): void => {
    setEditingId(null)
    setEditData({ name: '', budgetAmount: '' })
  }

  const saveEdit = async (cat: BudgetCategoryItem): Promise<void> => {
    const parsedAmount = parseFloat(editData.budgetAmount)
    if (!editData.name.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Por favor ingresa un nombre y un monto válido mayor a 0')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await createUpdateBudgetCategory({
        id: cat.id,
        name: editData.name.trim(),
        amount: parsedAmount,
        expense_category_id: cat.expenseCategoryId
      })
      if (result.ok) {
        toast.success('Presupuesto actualizado correctamente')
        setEditingId(null)
        router.refresh()
      } else {
        toast.error(result.message || 'Error al actualizar el presupuesto')
      }
    } catch {
      toast.error('Error inesperado al actualizar el presupuesto')
    } finally {
      setIsSubmitting(false)
    }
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

      <CardContent className='p-3'>
        {/* Vista móvil en tarjetas limpias */}
        <div className="space-y-3 sm:hidden">
          {sortedCategories.map((cat) => {
            const status = getStatus(cat)
            const diffDisplay = cat.paidAmount - cat.budgetAmount
            const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
            const isEditing = editingId === cat.id
            const selected = isSelected(cat.id)

            return (
              <div
                key={`${cat.id}-mobile`}
                onClick={() => { if (!isEditing) toggle(cat.id) }}
                className={cn(
                  'rounded-lg border p-3 space-y-2 cursor-pointer transition-colors',
                  selected && 'ring-2 ring-blue-500 bg-blue-50/40'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1" onClick={(e) => { if (isEditing) e.stopPropagation() }}>
                    {isEditing
                      ? (
                        <Input
                          value={editData.name}
                          onChange={(e) => { setEditData((prev) => ({ ...prev, name: e.target.value })) }}
                          disabled={isSubmitting}
                          className="h-8 text-sm font-semibold"
                          placeholder="Nombre"
                        />
                        )
                      : (
                        <>
                          <p className="font-semibold text-sm truncate">{cat.name}</p>
                          {cat.expenseCategoryName && (
                            <p className="text-xs text-muted-foreground truncate">
                              {cat.expenseCategoryName}
                            </p>
                          )}
                          {daysRemaining > 0 && cat.difference > 0 && (
                            <p className="text-xs text-muted-foreground">
                              Quedan {formatMXN(dailyAllowance)}/día ({daysRemaining} d)
                            </p>
                          )}
                        </>
                        )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => { e.stopPropagation() }}>
                    {!isEditing && <Badge variant={status.variant}>{status.label}</Badge>}
                    {isEditing
                      ? (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isSubmitting}
                            onClick={() => { void saveEdit(cat) }}
                            className="h-7 w-7 p-0 text-emerald-600"
                            aria-label="Guardar presupuesto"
                          >
                            <FiCheck className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isSubmitting}
                            onClick={cancelEdit}
                            className="h-7 w-7 p-0 text-muted-foreground"
                            aria-label="Cancelar edición"
                          >
                            <FiX className="h-4 w-4" />
                          </Button>
                        </>
                        )
                      : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isSubmitting}
                            onClick={() => { startEdit(cat) }}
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
                        </>
                        )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t">
                  <div>
                    <p className="text-muted-foreground">Meta</p>
                    {isEditing
                      ? (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={editData.budgetAmount}
                          onChange={(e) => { setEditData((prev) => ({ ...prev, budgetAmount: e.target.value })) }}
                          disabled={isSubmitting}
                          className="h-7 mt-0.5 text-xs tabular-nums"
                        />
                        )
                      : <p className="font-medium tabular-nums">{formatMXN(cat.budgetAmount)}</p>}
                  </div>
                  <div>
                    <p className="text-muted-foreground">Real</p>
                    <p className="font-medium tabular-nums">{formatMXN(cat.paidAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground">Dif.</p>
                    <p className={cn('font-semibold tabular-nums', diffDisplay > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                      {diffDisplay > 0 ? '+' : ''}{formatMXN(diffDisplay)}
                    </p>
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
              {sortedCategories.map((cat) => {
                const status = getStatus(cat)
                const diffDisplay = cat.paidAmount - cat.budgetAmount
                const dailyAllowance = daysRemaining > 0 && cat.difference > 0 ? cat.difference / daysRemaining : 0
                const isEditing = editingId === cat.id
                const selected = isSelected(cat.id)

                return (
                  <tr
                    key={cat.id}
                    onClick={() => { if (!isEditing) toggle(cat.id) }}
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
                    <td className="py-2 font-medium" onClick={(e) => { if (isEditing) e.stopPropagation() }}>
                      {isEditing
                        ? (
                          <Input
                            value={editData.name}
                            onChange={(e) => { setEditData((prev) => ({ ...prev, name: e.target.value })) }}
                            disabled={isSubmitting}
                            className="h-8 w-44 text-sm"
                          />
                          )
                        : cat.name}
                      {cat.expenseCategoryName && (
                        <p className="text-xs font-normal text-muted-foreground truncate">
                          {cat.expenseCategoryName}
                        </p>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {isEditing
                        ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editData.budgetAmount}
                            onChange={(e) => { setEditData((prev) => ({ ...prev, budgetAmount: e.target.value })) }}
                            disabled={isSubmitting}
                            className="h-8 w-28 ml-auto text-right text-sm tabular-nums"
                          />
                          )
                        : formatMXN(cat.budgetAmount)}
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
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </td>
                    <td className="py-2 text-right" onClick={(e) => { e.stopPropagation() }}>
                      <div className="inline-flex items-center justify-end gap-1">
                        {isEditing
                          ? (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isSubmitting}
                                onClick={() => { void saveEdit(cat) }}
                                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50"
                                aria-label="Guardar presupuesto"
                              >
                                <FiCheck className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isSubmitting}
                                onClick={cancelEdit}
                                className="h-8 w-8 p-0 text-muted-foreground"
                                aria-label="Cancelar edición"
                              >
                                <FiX className="h-4 w-4" />
                              </Button>
                            </>
                            )
                          : (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={isSubmitting}
                                onClick={() => { startEdit(cat) }}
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
                            </>
                            )}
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
        <div className="fixed bottom-0 left-4 z-10 mb-4 max-w-[calc(100vw-6.5rem)] sm:max-w-md rounded-md bg-blue-50 p-4 border border-blue-200 shadow-md">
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
    </Card>
  )
}
