'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getUserSessionServer } from '@/actions'
import {
  type ContributeReserveInput,
  type ReserveActionResponse
} from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

const contributeSchema = z.object({
  reserveId: z.number().int().positive(),
  walletId: z.number().int().positive('Selecciona una wallet.'),
  amount: z.number().gt(0, 'El abono debe ser mayor a $0.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida.'),
  note: z.string().trim().max(120).nullable().optional()
})

const roundCurrency = (value: number): number => Math.round(value * 100) / 100

export async function contributeToReserve(
  input: ContributeReserveInput
): Promise<ReserveActionResponse> {
  const user = await getUserSessionServer()
  if (!user) {
    return { ok: false, message: 'No autorizado' }
  }
  const userId = Number(user.id)

  const parsed = contributeSchema.safeParse(input)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { ok: false, message: firstIssue?.message ?? 'Datos inválidos' }
  }

  const { reserveId, walletId, amount, date, note } = parsed.data
  const cleanAmount = roundCurrency(amount)
  const movementDate = new Date(`${date}T00:00:00.000Z`)
  const expenseMonth = Number(date.split('-')[1])
  const cleanNote = note && note.length > 0 ? note : null

  try {
    const result = await prisma.$transaction(async (tx) => {
      const reserve = await tx.reserves.findFirst({
        where: { id: reserveId, is_active: true },
        select: { id: true, name: true, expense_category_id: true }
      })

      if (!reserve) {
        return { ok: false, message: 'Apartado no encontrado' }
      }

      const wallet = await tx.wallet.findUnique({
        where: { id: walletId },
        select: { id: true, type: true }
      })

      if (!wallet) {
        return { ok: false, message: 'Wallet no encontrada' }
      }

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: cleanAmount } }
      })

      const expense = await tx.expense.create({
        data: {
          name: cleanNote ? `${reserve.name} · ${cleanNote}` : `Apartado: ${reserve.name}`,
          amount: cleanAmount,
          expense_category_id: reserve.expense_category_id,
          place_id: 1,
          wallet_id: wallet.id,
          method: wallet.type,
          expense_date: movementDate,
          expense_month: expenseMonth,
          user_id: userId
        }
      })

      await tx.reserves.update({
        where: { id: reserve.id },
        data: {
          saved_amount: { increment: cleanAmount },
          updated_at: new Date()
        }
      })

      await tx.reserve_movements.create({
        data: {
          reserve_id: reserve.id,
          type: 'CONTRIBUTION',
          amount: cleanAmount,
          note: cleanNote,
          wallet_id: wallet.id,
          expense_id: expense.id,
          user_id: userId,
          movement_date: movementDate
        }
      })

      return { ok: true, message: `Abono registrado en ${reserve.name}` }
    })

    if (result.ok) {
      revalidatePath('/monedex/budget')
      revalidatePath('/monedex/dashboard')
      revalidatePath('/monedex/expenses')
    }

    return result
  } catch {
    return { ok: false, message: 'Error al registrar el abono' }
  }
}
