'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, type JSX } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { settleReserve } from '@/actions/monedex/reserves/settle-reserve'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { type ReserveItem } from '@/interfaces/reserve.interface'
import { formatCurrency } from '@/lib/helpers'

const settleFormSchema = z.object({
  actualAmount: z.coerce
    .number({
      required_error: 'Ingresa el monto real del recibo.',
      invalid_type_error: 'Ingresa un monto válido.'
    })
    .min(0, { message: 'El monto no puede ser negativo.' }),
  surplusAction: z.enum(['RETURN_TO_WALLET', 'KEEP_IN_RESERVE']),
  walletId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Fecha inválida.' }),
  note: z.string().trim().max(120, { message: 'Máximo 120 caracteres.' }).optional()
})

type SettleFormValues = z.infer<typeof settleFormSchema>

interface SettleReserveModalProps {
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

export function SettleReserveModal({
  reserve,
  wallets,
  onClose
}: SettleReserveModalProps): JSX.Element {
  const router = useRouter()

  const form = useForm<SettleFormValues>({
    resolver: zodResolver(settleFormSchema),
    defaultValues: {
      actualAmount: 0,
      surplusAction: 'KEEP_IN_RESERVE',
      walletId: '',
      date: getTodayIsoDate(),
      note: ''
    }
  })

  useEffect(() => {
    if (reserve) {
      form.reset({
        actualAmount: reserve.savedAmount > 0 ? reserve.savedAmount : reserve.targetAmount,
        surplusAction: 'KEEP_IN_RESERVE',
        walletId: wallets[0] ? String(wallets[0].id) : '',
        date: getTodayIsoDate(),
        note: ''
      })
    }
  }, [reserve, wallets, form])

  const actualAmount = Number(form.watch('actualAmount')) || 0
  const saved = reserve?.savedAmount ?? 0
  const diff = Math.round((actualAmount - saved) * 100) / 100
  const isExact = Math.abs(diff) < 0.005
  const isSurplus = diff < -0.005
  const isDeficit = diff > 0.005
  const needsWallet = isDeficit

  const onSubmit = async (values: SettleFormValues): Promise<void> => {
    if (!reserve) return
    if (needsWallet && !values.walletId) {
      form.setError('walletId', { message: 'Selecciona una wallet.' })
      return
    }

    const res = await settleReserve({
      reserveId: reserve.id,
      actualAmount: values.actualAmount,
      date: values.date,
      walletId: needsWallet && values.walletId ? Number(values.walletId) : null,
      surplusAction: values.surplusAction,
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

  return (
    <Dialog open={reserve !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto sm:max-w-[460px] rounded-2xl border-slate-200 p-6 shadow-xl gap-5">
        <DialogHeader className="text-start pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Liquidar {reserve?.name ?? ''}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                Cierra el ciclo actual con el monto real del recibo sin duplicar gastos.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs tabular-nums">
          <span className="text-muted-foreground">Apartado disponible</span>
          <strong className="text-sm text-emerald-700">{formatCurrency(saved)}</strong>
        </div>

        <Form {...form}>
          <form
            onSubmit={(e) => { void form.handleSubmit(onSubmit)(e) }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="actualAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Monto real del recibo</FormLabel>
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
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">Fecha de pago</FormLabel>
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

            {/* Dynamic settlement feedback */}
            {isExact && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                Pago exacto. La cajita volverá a <strong>$0.00</strong> sin descontar nada extra de tu wallet ni presupuesto.
              </div>
            )}

            {isSurplus && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 space-y-2.5 text-xs text-emerald-950">
                <p>
                  Te sobraron <strong>{formatCurrency(Math.abs(diff))}</strong>. ¿Qué quieres hacer con el sobrante?
                </p>
                <FormField
                  control={form.control}
                  name="surplusAction"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      className="space-y-1.5"
                    >
                      <label className="flex items-center gap-2 cursor-pointer">
                        <RadioGroupItem value="KEEP_IN_RESERVE" />
                        <span>Dejarlo en la cajita como adelanto</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <RadioGroupItem value="RETURN_TO_WALLET" />
                        <span>Regresarlo a la wallet de origen (ajusta el gasto y presupuesto)</span>
                      </label>
                    </RadioGroup>
                  )}
                />
              </div>
            )}

            {isDeficit && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                Faltaron <strong>{formatCurrency(diff)}</strong>. Solo esta diferencia se descontará de la wallet y se sumará al presupuesto de este mes.
              </div>
            )}

            {needsWallet && (
              <FormField
                control={form.control}
                name="walletId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700">
                      Wallet para cubrir la diferencia
                    </FormLabel>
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
            )}

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-slate-700">Nota (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: Recibo bimestre nov-dic"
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
                className="h-10 rounded-xl sm:px-6 bg-monedex-tertiary hover:bg-monedex-tertiary/90 text-monedex-light"
              >
                {isSubmitting ? 'Liquidando...' : 'Confirmar liquidación'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
