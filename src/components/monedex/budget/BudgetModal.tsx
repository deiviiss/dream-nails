'use client'

import { Pencil, Wallet } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, type JSX } from 'react'
import {
  BudgetCategoryForm,
  type BudgetCategoryInitialData
} from './BudgetCategoryForm'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'

interface BudgetModalProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  budgetToEdit?: BudgetCategoryInitialData | null
}

export function BudgetModal({
  open,
  onOpenChange,
  budgetToEdit = null
}: BudgetModalProps): JSX.Element {
  const router = useRouter()
  const isEditing = Boolean(budgetToEdit)

  const handleClose = (): void => {
    onOpenChange?.(false)
  }

  const handleSuccess = (): void => {
    onOpenChange?.(false)
    router.refresh()
  }

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && open) {
        onOpenChange?.(false)
      }
    }

    if (open) {
      document.addEventListener('keydown', handleEscape)
      return () => { document.removeEventListener('keydown', handleEscape) }
    }
  }, [open, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[440px] rounded-2xl border-slate-200 p-6 shadow-xl gap-5">
        <DialogHeader className="text-start pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-monedex-tertiary/10 text-monedex-tertiary flex items-center justify-center shrink-0">
              {isEditing
                ? <Pencil className="w-5 h-5" />
                : <Wallet className="w-5 h-5" />}
            </div>
            <div className="space-y-1 min-w-0">
              <DialogTitle className="text-lg font-semibold text-slate-900">
                {isEditing
                  ? 'Editar presupuesto'
                  : 'Nuevo presupuesto'}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                {isEditing
                  ? 'Actualiza el nombre, la categoría de gasto o el monto mensual.'
                  : 'Asigna un monto mensual a una categoría de gasto.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <BudgetCategoryForm
          initialData={budgetToEdit}
          onSuccess={handleSuccess}
          onCancel={handleClose}
        />
      </DialogContent>
    </Dialog>
  )
}
