'use client'

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Undo2
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type JSX } from 'react'
import toast from 'react-hot-toast'
import { ContributeReserveModal } from './ContributeReserveModal'
import { ReserveFormModal } from './ReserveFormModal'
import { SettleReserveModal } from './SettleReserveModal'
import { deleteReserve } from '@/actions/monedex/reserves/delete-reserve'
import { deleteReserveMovement } from '@/actions/monedex/reserves/delete-reserve-movement'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  type ReserveItem,
  type ReserveMovementTypeValue
} from '@/interfaces/reserve.interface'
import { formatCurrency, formatDateToLocal } from '@/lib/helpers'
import { cn } from '@/lib/utils'

interface ReservesSectionProps {
  reserves: ReserveItem[]
  totalSaved: number
  wallets: Array<{ id: number, name: string }>
  expenseCategories: Array<{ id: number, name: string }>
}

const MOVEMENT_LABELS: Record<ReserveMovementTypeValue, string> = {
  CONTRIBUTION: 'Abono',
  SETTLEMENT: 'Liquidación',
  SURPLUS_RETURN: 'Sobrante devuelto'
}

export function ReservesSection({
  reserves,
  totalSaved,
  wallets,
  expenseCategories
}: ReservesSectionProps): JSX.Element {
  const router = useRouter()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [reserveToEdit, setReserveToEdit] = useState<ReserveItem | null>(null)
  const [reserveToContribute, setReserveToContribute] = useState<ReserveItem | null>(null)
  const [reserveToSettle, setReserveToSettle] = useState<ReserveItem | null>(null)
  const [reserveToDelete, setReserveToDelete] = useState<ReserveItem | null>(null)
  const [movementIdToRevert, setMovementIdToRevert] = useState<number | null>(null)
  const [expandedIds, setExpandedIds] = useState<number[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const toggleHistory = (id: number): void => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleOpenCreate = (): void => {
    setReserveToEdit(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (reserve: ReserveItem): void => {
    setReserveToEdit(reserve)
    setIsFormOpen(true)
  }

  const requestDeleteReserve = (reserve: ReserveItem): void => {
    if (reserve.savedAmount > 0.005) {
      toast.error('Liquida el apartado ($0.00) antes de eliminarlo')
      return
    }
    setReserveToDelete(reserve)
  }

  const handleConfirmDeleteReserve = async (): Promise<void> => {
    if (!reserveToDelete) return
    const target = reserveToDelete
    setBusyId(`reserve-${target.id}`)
    try {
      const res = await deleteReserve(target.id)
      if (res.ok) {
        toast.success(res.message)
        setReserveToDelete(null)
        router.refresh()
      } else {
        toast.error(res.message)
      }
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmRevertMovement = async (): Promise<void> => {
    if (movementIdToRevert === null) return
    const targetId = movementIdToRevert
    setBusyId(`mov-${targetId}`)
    try {
      const res = await deleteReserveMovement(targetId)
      if (res.ok) {
        toast.success(res.message)
        setMovementIdToRevert(null)
        router.refresh()
      } else {
        toast.error(res.message)
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Top summary card */}
      <Card className="border rounded-xl bg-white shadow-sm">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total en cajitas apartadas</p>
              <p className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-600">
                {formatCurrency(totalSaved)}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            className="gap-1.5 rounded-lg bg-monedex-tertiary hover:bg-monedex-tertiary/90 text-monedex-light"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo apartado</span>
          </Button>
        </CardContent>
      </Card>

      {/* Reserves list */}
      {reserves.length === 0
        ? (
          <Card className="border rounded-xl bg-white">
            <CardContent className="py-10 px-4 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Aún no tienes apartados. Crea uno para separar dinero de pagos periódicos (ej. CFE, Alquiler).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenCreate}
                className="gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Crear primer apartado</span>
              </Button>
            </CardContent>
          </Card>
          )
        : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {reserves.map((reserve) => {
              const rawPct = reserve.targetAmount > 0
                ? Math.round((reserve.savedAmount / reserve.targetAmount) * 100)
                : 0
              const barPct = Math.min(rawPct, 100)
              const remaining = Math.max(0, reserve.targetAmount - reserve.savedAmount)
              const isReady = reserve.savedAmount >= reserve.targetAmount && reserve.targetAmount > 0
              const isExpanded = expandedIds.includes(reserve.id)
              const isDeleting = busyId === `reserve-${reserve.id}`

              return (
                <Card key={reserve.id} className="border rounded-xl bg-white shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-base text-slate-900 truncate">
                            {reserve.name}
                          </h3>
                          {isReady
                            ? (
                              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-[11px]">
                                Meta lista
                              </Badge>
                              )
                            : reserve.cycleLabel && (
                              <Badge variant="secondary" className="text-[11px]">
                                {reserve.cycleLabel}
                              </Badge>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          Categoría: {reserve.expenseCategoryName}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => { handleOpenEdit(reserve) }}
                          className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                          aria-label={`Editar ${reserve.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isDeleting}
                          onClick={() => { requestDeleteReserve(reserve) }}
                          className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50"
                          aria-label={`Eliminar ${reserve.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* KPIs */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 tabular-nums">
                      <div>
                        <p className="text-[11px] text-muted-foreground">Apartado</p>
                        <p className="text-sm font-bold text-emerald-600">
                          {formatCurrency(reserve.savedAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">Meta recibo</p>
                        <p className="text-sm font-bold text-slate-900">
                          {formatCurrency(reserve.targetAmount)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-muted-foreground">Falta</p>
                        <p className={cn('text-sm font-bold', isReady ? 'text-emerald-600' : 'text-amber-700')}>
                          {formatCurrency(remaining)}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={cn(
                            'h-full transition-all duration-300',
                            isReady ? 'bg-emerald-500' : 'bg-monedex-tertiary'
                          )}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                        <span>{rawPct}% juntado</span>
                        <span>
                          {reserve.movements.length}{' '}
                          {reserve.movements.length === 1 ? 'movimiento' : 'movimientos'}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => { setReserveToContribute(reserve) }}
                          className="h-8 gap-1 bg-monedex-tertiary hover:bg-monedex-tertiary/90 text-white text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Abonar</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={reserve.savedAmount <= 0}
                          onClick={() => { setReserveToSettle(reserve) }}
                          className="h-8 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Liquidar</span>
                        </Button>
                      </div>

                      {reserve.movements.length > 0 && (
                        <button
                          type="button"
                          onClick={() => { toggleHistory(reserve.id) }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          <span>{isExpanded ? 'Ocultar historial' : 'Historial'}</span>
                          {isExpanded
                            ? <ChevronUp className="w-3.5 h-3.5" />
                            : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>

                    {/* Expandable movement history */}
                    {isExpanded && reserve.movements.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-100 space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {reserve.movements.map((mov) => {
                          const isContribution = mov.type === 'CONTRIBUTION'
                          const isReverting = busyId === `mov-${mov.id}`
                          return (
                            <div
                              key={mov.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-slate-800 truncate">
                                  {MOVEMENT_LABELS[mov.type]}
                                  {mov.note ? ` · ${mov.note}` : ''}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {formatDateToLocal(mov.movementDateIso)}
                                  {mov.walletName ? ` · ${mov.walletName}` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={cn(
                                    'font-semibold tabular-nums',
                                    isContribution
                                      ? 'text-emerald-600'
                                      : mov.type === 'SURPLUS_RETURN'
                                        ? 'text-sky-600'
                                        : 'text-slate-700'
                                  )}
                                >
                                  {isContribution ? '+' : ''}{formatCurrency(mov.amount)}
                                </span>
                                {isContribution && (
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    disabled={isReverting}
                                    onClick={() => { setMovementIdToRevert(mov.id) }}
                                    className="h-6 w-6 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                    aria-label="Revertir abono"
                                    title="Revertir abono"
                                  >
                                    <Undo2 className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
          )}

      {/* Modals */}
      <ReserveFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        reserveToEdit={reserveToEdit}
        expenseCategories={expenseCategories}
      />

      <ContributeReserveModal
        reserve={reserveToContribute}
        wallets={wallets}
        onClose={() => { setReserveToContribute(null) }}
      />

      <SettleReserveModal
        reserve={reserveToSettle}
        wallets={wallets}
        onClose={() => { setReserveToSettle(null) }}
      />

      {/* Delete Reserve Confirmation Dialog */}
      <Dialog
        open={reserveToDelete !== null}
        onOpenChange={(open) => { if (!open) setReserveToDelete(null) }}
      >
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[420px] rounded-2xl border-slate-200 p-6 shadow-xl">
          <DialogHeader className="text-start">
            <DialogTitle>¿Eliminar apartado?</DialogTitle>
            <DialogDescription>
              Se eliminará &ldquo;{reserveToDelete?.name}&rdquo; de tu lista de apartados. Si tiene historial, se archivará para conservar el registro.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setReserveToDelete(null) }}
              disabled={busyId !== null}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => { void handleConfirmDeleteReserve() }}
              disabled={busyId !== null}
              className="rounded-xl"
            >
              {busyId !== null ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revert Movement Confirmation Dialog */}
      <Dialog
        open={movementIdToRevert !== null}
        onOpenChange={(open) => { if (!open) setMovementIdToRevert(null) }}
      >
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[420px] rounded-2xl border-slate-200 p-6 shadow-xl">
          <DialogHeader className="text-start">
            <DialogTitle>¿Revertir este abono?</DialogTitle>
            <DialogDescription>
              Se regresará el dinero a la wallet y se eliminará el gasto asociado del presupuesto y del Timeline.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setMovementIdToRevert(null) }}
              disabled={busyId !== null}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => { void handleConfirmRevertMovement() }}
              disabled={busyId !== null}
              className="rounded-xl"
            >
              {busyId !== null ? 'Revirtiendo...' : 'Revertir abono'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
