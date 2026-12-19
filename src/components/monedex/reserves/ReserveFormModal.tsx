'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, PiggyBank } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, type JSX } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { createUpdateReserve } from '@/actions/monedex/reserves/create-update-reserve'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { type ReserveItem } from '@/interfaces/reserve.interface'

const reserveFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'El nombre debe tener al menos 2 caracteres.' })
    .max(100, { message: 'Máximo 100 caracteres.' }),
  expenseCategoryId: z
    .string()
    .min(1, { message: 'Selecciona una categoría de gasto.' }),
  targetAmount: z.coerce
    .number({
      required_error: 'La meta es requerida.',
      invalid_type_error: 'Ingresa un monto numérico válido.'
    })
    .gt(0, { message: 'La meta debe ser mayor a $0.' }),
  cycleLabel: z.string().trim().max(50, { message: 'Máximo 50 caracteres.' }).optional()
})

type ReserveFormValues = z.infer<typeof reserveFormSchema>

interface ReserveFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  reserveToEdit: ReserveItem | null
  expenseCategories: Array<{ id: number, name: string }>
}

export function ReserveFormModal({
  open,
  onOpenChange,
  reserveToEdit,
  expenseCategories
}: ReserveFormModalProps): JSX.Element {
  const router = useRouter()
  const isEditing = reserveToEdit !== null

  const form = useForm<ReserveFormValues>({
    resolver: zodResolver(reserveFormSchema),
    defaultValues: {
      name: '',
      expenseCategoryId: '',
      targetAmount: 0,
      cycleLabel: ''
    }
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: reserveToEdit?.name ?? '',
        expenseCategoryId: reserveToEdit ? String(reserveToEdit.expenseCategoryId) : '',
        targetAmount: reserveToEdit?.targetAmount ?? 0,
        cycleLabel: reserveToEdit?.cycleLabel ?? ''
      })
    }
  }, [open, reserveToEdit, form])

  const onSubmit = async (values: ReserveFormValues): Promise<void> => {
    const res = await createUpdateReserve({
      id: reserveToEdit?.id,
      name: values.name,
      targetAmount: values.targetAmount,
      expenseCategoryId: Number(values.expenseCategoryId),
      cycleLabel: values.cycleLabel ? values.cycleLabel : null
    })

    if (res.ok) {
      toast.success(res.message)
      onOpenChange(false)
      router.refresh()
    } else {
      toast.error(res.message)
    }
  }

  const isSubmitting = form.formState.isSubmitting

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-[440px] rounded-2xl border-slate-200 p-6 shadow-xl gap-5">
        <DialogHeader className="text-start pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-monedex-tertiary/10 text-monedex-tertiary flex items-center justify-center shrink-0">
              {isEditing
                ? <Pencil className="w-5 h-5" />
                : <PiggyBank className="w-5 h-5" />}
            </div>
            <div className="space-y-1 min-w-0">
              <DialogTitle className="text-lg font-semibold text-slate-900">
                {isEditing ? 'Editar apartado' : 'Nuevo apartado'}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                {isEditing
                  ? 'Actualiza el nombre, meta, ciclo o categoría ligada.'
                  : 'Crea una cajita para juntar poco a poco pagos periódicos.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(e) => { void form.handleSubmit(onSubmit)(e) }}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-slate-700">Nombre del apartado</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: CFE, Alquiler"
                      autoComplete="off"
                      disabled={isSubmitting}
                      className="h-10 rounded-xl"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expenseCategoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-slate-700">Categoría de gasto ligada</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <FormControl>
                      <SelectTrigger className="h-10 rounded-xl">
                        <SelectValue placeholder="Selecciona una categoría" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="rounded-xl">
                      {expenseCategories.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="targetAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Meta del recibo</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          $
                        </span>
                        <Input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          disabled={isSubmitting}
                          className="h-10 rounded-xl pl-7 tabular-nums"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cycleLabel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Frecuencia (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Cada 2 meses"
                        autoComplete="off"
                        disabled={isSubmitting}
                        className="h-10 rounded-xl"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => { onOpenChange(false) }}
                disabled={isSubmitting}
                className="h-10 rounded-xl sm:px-5"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-xl sm:px-6 bg-monedex-tertiary hover:bg-monedex-tertiary/90 text-monedex-light"
              >
                {isSubmitting
                  ? 'Guardando...'
                  : (isEditing ? 'Guardar cambios' : 'Crear apartado')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
