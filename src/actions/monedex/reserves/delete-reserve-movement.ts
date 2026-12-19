'use server'

import { revalidatePath } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import { type ReserveActionResponse } from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

const roundCurrency = (value: number): number => Math.round(value * 100) / 100

export async function deleteReserveMovement(
  movementId: number
): Promise<ReserveActionResponse> {
  const user = await getUserSessionServer()
  if (!user) {
    return { ok: false, message: 'No autorizado' }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const movement = await tx.reserve_movements.findUnique({
        where: { id: movementId },
        include: {
          reserves: {
            select: { id: true, saved_amount: true }
          }
        }
      })

      if (!movement) {
        return { ok: false, message: 'Movimiento no encontrado' }
      }

      if (movement.type !== 'CONTRIBUTION') {
        return { ok: false, message: 'Solo se pueden revertir abonos individuales' }
      }

      if (movement.wallet_id !== null) {
        await tx.wallet.update({
          where: { id: movement.wallet_id },
          data: { balance: { increment: movement.amount } }
        })
      }

      const nextSaved = Math.max(
        0,
        roundCurrency(movement.reserves.saved_amount - movement.amount)
      )

      await tx.reserves.update({
        where: { id: movement.reserves.id },
        data: { saved_amount: nextSaved, updated_at: new Date() }
      })

      await tx.reserve_movements.delete({
        where: { id: movement.id }
      })

      if (movement.expense_id !== null) {
        await tx.expense.delete({
          where: { id: movement.expense_id }
        })
      }

      return { ok: true, message: 'Abono revertido correctamente' }
    })

    if (result.ok) {
      revalidatePath('/monedex/budget')
      revalidatePath('/monedex/dashboard')
      revalidatePath('/monedex/expenses')
    }

    return result
  } catch {
    return { ok: false, message: 'Error al revertir el abono' }
  }
}
