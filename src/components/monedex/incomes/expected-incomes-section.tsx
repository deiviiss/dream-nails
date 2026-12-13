'use client'

import { CheckCircle2, ChevronDown, ChevronUp, Clock, Pencil, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type JSX } from 'react'
import toast from 'react-hot-toast'
import { confirmExpectedIncome } from '@/actions/monedex/incomes/confirm-expected-income'
import { deleteIncomeById } from '@/actions/monedex/incomes/delete-income-by-id'
import type { ExpectedIncomeItem } from '@/actions/monedex/incomes/fetch-expected-incomes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/helpers'

interface ExpectedIncomesSectionProps {
  items: ExpectedIncomeItem[]
}

export function ExpectedIncomesSection({ items }: ExpectedIncomesSectionProps): JSX.Element | null {
  const router = useRouter()
  const [busyId, setBusyId] = useState<number | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  if (items.length === 0) {
    return null
  }

  const totalExpected = items.reduce((sum, item) => sum + item.amount, 0)

  const handleConfirm = async (id: number): Promise<void> => {
    if (busyId !== null) return
    setBusyId(id)
    try {
      const res = await confirmExpectedIncome(id)
      if (res.ok) {
        toast.success(res.message)
        router.refresh()
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Error al confirmar el cobro')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id: number): Promise<void> => {
    if (busyId !== null) return
    if (!confirm('¿Eliminar este ingreso esperado?')) return
    setBusyId(id)
    try {
      const res = await deleteIncomeById(id)
      if (res.ok) {
        toast.success('Ingreso esperado eliminado')
        router.refresh()
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Error al eliminar')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card className="border-amber-200 bg-amber-50/70">
      <CardContent className="px-4 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-950">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Por cobrar ({items.length}):</span>
            </span>
            <Badge variant="secondary" className="w-fit bg-amber-100 text-amber-900 tabular-nums">
              {formatCurrency(totalExpected)}
            </Badge>
          </div>

          <button
            type="button"
            onClick={() => { setIsExpanded((prev) => !prev) }}
            className="inline-flex items-center gap-1 font-medium text-amber-800 hover:underline"
          >
            <span>{isExpanded ? 'Ocultar detalle' : 'Ver detalle'}</span>
            {isExpanded
              ? <ChevronUp className="w-3.5 h-3.5" />
              : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isExpanded && (
          <div className="space-y-2.5 pt-2.5 border-t border-amber-200">
            {items.map((item) => {
              const isBusy = busyId === item.id
              const dateLabel = new Date(item.incomeDate).toLocaleDateString('es-MX', {
                day: '2-digit',
                month: 'short',
                timeZone: 'UTC'
              })
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border bg-white p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900 truncate">{item.name}</span>
                      <Badge variant="outline" className="text-[11px]">{item.categoryName}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {dateLabel} · Destino: {item.walletName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <span className="font-bold text-sm text-amber-700 tabular-nums">
                      {formatCurrency(item.amount)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() => { void handleConfirm(item.id) }}
                        className="h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isBusy ? 'Confirmando...' : 'Confirmar cobro'}
                      </Button>

                      <Link
                        href={`/monedex/incomes/${item.id}`}
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md border hover:bg-muted text-slate-600"
                        aria-label="Editar ingreso esperado"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Link>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={busyId !== null}
                        onClick={() => { void handleDelete(item.id) }}
                        className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        aria-label="Eliminar ingreso esperado"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
