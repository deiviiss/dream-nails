'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { PlusCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, type JSX } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { contributeToReserve } from '@/actions/monedex/reserves/contribute-to-reserve'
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
import { formatCurrency } from '@/lib/helpers'

const contributeFormSchema = z.object({
  amount: z.coerce
    .number({
      required_error: 'El monto es requerido.',
      invalid_type_error: 'Ingresa un monto válido.'
    })
    .gt(0, { message: 'El abono debe ser mayor a $0.' }),
  walletId: z.string().min(1, { message: 'Selecciona una wallet.' }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Fecha inválida.' }),
  note: z.string().trim().max(120, { message: 'Máximo 120 caracteres.' }).optional()
})

type ContributeFormValues = z.infer<typeof contributeFormSchema>

interface ContributeReserveModalProps {
  reserve: ReserveItem | null
  wallets: Array<{ id: number, name: string }>
  onClose: () => void
}

function getTodayIsoDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function ContributeReserveModal({
  reserve,
  wallets,
  onClose
}: ContributeReserveModalProps): JSX.Element {
  const router = useRouter()

  const form = useForm<ContributeFormValues>({
    resolver: zodResolver(contributeFormSchema),
    defaultValues: {
      amount: 0,
      walletId: '',
      date: getTodayIsoDate(),
      note: ''
    }
  })

  useEffect(() => {
    if (reserve) {
      form.reset({
        amount: 0,
        walletId: wallets[0] ? String(wallets[0].id) : '',
        date: getTodayIsoDate(),
        note: ''
      })
    }
  }, [reserve, wallets, form])

  const onSubmit = async (values: ContributeFormValues): Promise<void> => {
    if (!reserve) return

    const res = await contributeToReserve({
      reserveId: reserve.id,
      walletId: Number(values.walletId),
      amount: values.amount,
      date: values.date,
      note: values.note ? values.note : null
    })

    if (res.ok) {
      toast.success(res.message)
      onClose()
      router.refresh()
    } else {
      toast.error(res.message)
    }
  }

  const isSubmitting = form.formState.isSubmitting
  const remaining = reserve ? Math.max(0, reserve.targetAmount - reserve.savedAmount) : 0

  return (
    <Dialog open={reserve !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-[440px] rounded-2xl border-slate-200 p-6 shadow-xl gap-5">
        <DialogHeader className="text-start pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Abonar a {reserve?.name ?? ''}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                Se descuenta de tu wallet y suma al presupuesto mensual de{' '}
                <strong>{reserve?.expenseCategoryName}</strong>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {reserve && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs tabular-nums">
            <span className="text-muted-foreground">
              Llevas <strong className="text-slate-900">{formatCurrency(reserve.savedAmount)}</strong> de{' '}
              {formatCurrency(reserve.targetAmount)}
            </span>
            <span className="font-semibold text-amber-700">
              Falta {formatCurrency(remaining)}
            </span>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={(e) => { void form.handleSubmit(onSubmit)(e) }}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-slate-700">Monto a apartar</FormLabel>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="walletId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Wallet origen</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger className="h-10 rounded-xl">
                          <SelectValue placeholder="Selecciona wallet" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-xl">
                        {wallets.map((w) => (
                          <SelectItem key={w.id} value={String(w.id)}>
                            {w.name}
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
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Fecha</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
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

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-slate-700">Nota (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: 1ra quincena dic"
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

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
                className="h-10 rounded-xl sm:px-5"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-xl sm:px-6 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSubmitting ? 'Registrando...' : 'Registrar abono'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
