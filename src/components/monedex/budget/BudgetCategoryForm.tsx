'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type JSX } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { createUpdateBudgetCategory } from '@/actions/monedex/budget/create-update-budget-category'
import { getExpenseCategories } from '@/actions/monedex/budget/get-expense-categories'
import { Button } from '@/components/ui/button'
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

const budgetCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'El nombre debe tener al menos 2 caracteres.' })
    .max(100, { message: 'El nombre debe tener máximo 100 caracteres.' }),
  expense_category_id: z
    .string()
    .min(1, { message: 'Selecciona una categoría de gasto.' }),
  amount: z.coerce
    .number({
      required_error: 'El monto asignado es requerido.',
      invalid_type_error: 'Ingresa un monto numérico válido.'
    })
    .gt(0, { message: 'El monto debe ser mayor a $0.' })
})

type BudgetCategoryFormValues = z.infer<typeof budgetCategorySchema>

export interface BudgetCategoryInitialData {
  id: number
  name: string
  amount: number
  expense_category_id: number
}

interface BudgetCategoryFormProps {
  initialData?: BudgetCategoryInitialData | null
  onSuccess?: () => void
  onCancel?: () => void
}

export function BudgetCategoryForm({
  initialData,
  onSuccess,
  onCancel
}: BudgetCategoryFormProps): JSX.Element {
  const router = useRouter()
  const isEditing = Boolean(initialData)
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [expenseCategories, setExpenseCategories] = useState<
  Array<{ id: number, name: string, description: string | null }>
  >([])

  const form = useForm<BudgetCategoryFormValues>({
    resolver: zodResolver(budgetCategorySchema),
    defaultValues: {
      name: initialData?.name ?? '',
      expense_category_id: initialData ? String(initialData.expense_category_id) : '',
      amount: initialData?.amount ?? 0
    }
  })

  useEffect(() => {
    form.reset({
      name: initialData?.name ?? '',
      expense_category_id: initialData ? String(initialData.expense_category_id) : '',
      amount: initialData?.amount ?? 0
    })
  }, [initialData, form])

  useEffect(() => {
    const loadExpenseCategories = async (): Promise<void> => {
      try {
        const result = await getExpenseCategories()
        if (result.ok && result.expenseCategories) {
          setExpenseCategories(result.expenseCategories)
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error loading expense categories:', error)
      } finally {
        setIsLoadingCategories(false)
      }
    }
    void loadExpenseCategories()
  }, [])

  const onSubmit = async (values: BudgetCategoryFormValues): Promise<void> => {
    try {
      const result = await createUpdateBudgetCategory({
        id: initialData?.id,
        name: values.name.trim(),
        amount: values.amount,
        expense_category_id: Number(values.expense_category_id)
      })

      if (result.ok) {
        toast.success(
          isEditing
            ? 'Presupuesto actualizado correctamente'
            : 'Presupuesto creado correctamente'
        )
        if (!isEditing) {
          form.reset({ name: '', expense_category_id: '', amount: 0 })
        }
        router.refresh()
        onSuccess?.()
      } else {
        toast.error(result.message || 'Error al guardar el presupuesto')
      }
    } catch {
      toast.error('Error inesperado al guardar el presupuesto')
    }
  }

  const isSubmitting = form.formState.isSubmitting

  return (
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
              <FormLabel className="text-slate-700">Nombre del presupuesto</FormLabel>
              <FormControl>
                <Input
                  placeholder="Ej: Despensa, Transporte"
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
          name="expense_category_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-slate-700">Categoría de gasto</FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting || isLoadingCategories}
              >
                <FormControl>
                  <SelectTrigger className="h-10 rounded-xl">
                    <SelectValue
                      placeholder={
                        isLoadingCategories
                          ? 'Cargando categorías...'
                          : 'Selecciona una categoría de gasto'
                      }
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="rounded-xl">
                  {expenseCategories.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-slate-700">Monto asignado</FormLabel>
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

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-100">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="h-10 rounded-xl sm:px-5"
            >
              Cancelar
            </Button>
          )}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-10 rounded-xl sm:px-6 bg-monedex-tertiary hover:bg-monedex-tertiary/90 text-monedex-light"
          >
            {isSubmitting
              ? (isEditing ? 'Guardando...' : 'Creando...')
              : (isEditing ? 'Guardar cambios' : 'Crear presupuesto')}
          </Button>
        </div>
      </form>
    </Form>
  )
}
