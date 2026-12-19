'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getUserSessionServer } from '@/actions'
import {
  type ReserveActionResponse,
  type SettleReserveInput
} from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

const settleSchema = z.object({
  reserveId: z.number().int().positive(),
  actualAmount: z.number().min(0, 'El monto del recibo no puede ser negativo.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida.'),
  walletId: z.number().int().positive().nullable().optional(),
  surplusAction: z.enum(['RETURN_TO_WALLET', 'KEEP_IN_RESERVE']),
  note: z.string().trim().max(120, 'Máximo 120 caracteres.').nullable().optional()
})

const roundCurrency = (value: number): number => Math.round(value * 100) / 100

export async function settleReserve(
  input: SettleReserveInput
): Promise<ReserveActionResponse> {
  const user = await getUserSessionServer()
  if (!user) {
    return { ok: false, message: 'No autorizado' }
  }
  const userId = Number(user.id)

  const parsed = settleSchema.safeParse(input)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { ok: false, message: firstIssue?.message ?? 'Datos inválidos' }
  }

  const { reserveId, actualAmount, date, walletId, surplusAction, note } = parsed.data
  const cleanActual = roundCurrency(actualAmount)
  const movementDate = new Date(`${date}T00:00:00.000Z`)
  const expenseMonth = Number(date.split('-')[1])
  const cleanNote = note && note.length > 0 ? note : null

  try {
    const result = await prisma.$transaction(async (tx) => {
      const reserve = await tx.reserves.findFirst({
        where: { id: reserveId, is_active: true },
        select: { id: true, name: true, saved_amount: true, expense_category_id: true }
      })

      if (!reserve) {
        return { ok: false, message: 'Apartado no encontrado' }
      }

      const contributionMovements = await tx.reserve_movements.findMany({
        where: {
          reserve_id: reserve.id,
          type: 'CONTRIBUTION',
          expense_id: { not: null }
        },
        include: {
          expenses: {
            select: { id: true, name: true, amount: true }
          }
        },
        orderBy: [{ movement_date: 'desc' }, { created_at: 'desc' }]
      })

      // Rename all previous "Apartado: <Name>" expenses to "<Name>" on settlement
      const renamePreviousExpenses = async (): Promise<void> => {
        const prefix = `Apartado: ${reserve.name}`
        const idsToRename = contributionMovements
          .filter((m) => m.expenses !== null && m.expenses.name === prefix)
          .map((m) => m.expenses?.id)
          .filter((id): id is number => id !== undefined)

        if (idsToRename.length > 0) {
          await tx.expense.updateMany({
            where: { id: { in: idsToRename } },
            data: { name: reserve.name }
          })
        }
      }

      const saved = roundCurrency(reserve.saved_amount)
      const diff = roundCurrency(cleanActual - saved)

      // Exact payment: reset reserve without touching wallet or budget
      if (Math.abs(diff) < 0.005) {
        await renamePreviousExpenses()

        await tx.reserves.update({
          where: { id: reserve.id },
          data: { saved_amount: 0, updated_at: new Date() }
        })

        await tx.reserve_movements.create({
          data: {
            reserve_id: reserve.id,
            type: 'SETTLEMENT',
            amount: cleanActual,
            note: cleanNote ?? 'Liquidación exacta',
            user_id: userId,
            movement_date: movementDate
          }
        })

        return { ok: true, message: `${reserve.name} liquidado exactamente` }
      }

      // Surplus: bill was lower than saved amount
      if (diff < 0) {
        const surplus = roundCurrency(saved - cleanActual)

        if (surplusAction === 'KEEP_IN_RESERVE') {
          await renamePreviousExpenses()

          await tx.reserves.update({
            where: { id: reserve.id },
            data: { saved_amount: surplus, updated_at: new Date() }
          })

          await tx.reserve_movements.create({
            data: {
              reserve_id: reserve.id,
              type: 'SETTLEMENT',
              amount: cleanActual,
              note: cleanNote ?? `Liquidación (sobrante $${surplus.toFixed(2)} queda en cajita)`,
              user_id: userId,
              movement_date: movementDate
            }
          })

          return {
            ok: true,
            message: `${reserve.name} liquidado. $${surplus.toFixed(2)} quedan como adelanto`
          }
        }

        // Return surplus directly to the origin wallet(s) (LIFO) and adjust linked expenses
        let remainingSurplus = surplus
        const returnedByWallet = new Map<number, number>()

        for (const mov of contributionMovements) {
          if (remainingSurplus <= 0.005) break
          if (!mov.expenses) continue

          const targetWalletId = mov.wallet_id
          let reduced = 0

          if (mov.expenses.amount <= remainingSurplus + 0.005) {
            reduced = roundCurrency(mov.expenses.amount)
            await tx.reserve_movements.update({
              where: { id: mov.id },
              data: { expense_id: null }
            })
            await tx.expense.delete({ where: { id: mov.expenses.id } })
            remainingSurplus = roundCurrency(Math.max(0, remainingSurplus - reduced))
          } else {
            reduced = remainingSurplus
            const nextAmount = roundCurrency(mov.expenses.amount - remainingSurplus)
            await tx.expense.update({
              where: { id: mov.expenses.id },
              data: { amount: nextAmount }
            })
            remainingSurplus = 0
          }

          if (targetWalletId !== null && reduced > 0) {
            const current = returnedByWallet.get(targetWalletId) ?? 0
            returnedByWallet.set(targetWalletId, roundCurrency(current + reduced))
          }
        }

        const returnedEntries = Array.from(returnedByWallet.entries())
        for (const [originWalletId, amountToReturn] of returnedEntries) {
          await tx.wallet.update({
            where: { id: originWalletId },
            data: { balance: { increment: amountToReturn } }
          })

          await tx.reserve_movements.create({
            data: {
              reserve_id: reserve.id,
              type: 'SURPLUS_RETURN',
              amount: amountToReturn,
              note: 'Sobrante devuelto a wallet de origen',
              wallet_id: originWalletId,
              user_id: userId,
              movement_date: movementDate
            }
          })
        }

        await renamePreviousExpenses()

        await tx.reserves.update({
          where: { id: reserve.id },
          data: { saved_amount: 0, updated_at: new Date() }
        })

        await tx.reserve_movements.create({
          data: {
            reserve_id: reserve.id,
            type: 'SETTLEMENT',
            amount: cleanActual,
            note: cleanNote ?? 'Liquidación de recibo',
            user_id: userId,
            movement_date: movementDate
          }
        })

        return {
          ok: true,
          message: `${reserve.name} liquidado. Se devolvieron $${surplus.toFixed(2)} a la wallet de origen`
        }
      }

      // Deficit: bill was higher than saved amount
      const deficit = diff
      if (!walletId) {
        return { ok: false, message: 'Selecciona la wallet para cubrir la diferencia' }
      }

      const wallet = await tx.wallet.findUnique({
        where: { id: walletId },
        select: { id: true, type: true }
      })
      if (!wallet) {
        return { ok: false, message: 'Wallet no encontrada' }
      }

      await renamePreviousExpenses()

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: deficit } }
      })

      const expense = await tx.expense.create({
        data: {
          name: cleanNote ? `${reserve.name} · ${cleanNote}` : reserve.name,
          amount: deficit,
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
        data: { saved_amount: 0, updated_at: new Date() }
      })

      await tx.reserve_movements.create({
        data: {
          reserve_id: reserve.id,
          type: 'SETTLEMENT',
          amount: cleanActual,
          note: cleanNote ?? `Liquidación (faltante $${deficit.toFixed(2)} cubierto)`,
          wallet_id: wallet.id,
          expense_id: expense.id,
          user_id: userId,
          movement_date: movementDate
        }
      })

      return {
        ok: true,
        message: `${reserve.name} liquidado. Diferencia de $${deficit.toFixed(2)} descontada`
      }
    })

    if (result.ok) {
      revalidatePath('/monedex/budget')
      revalidatePath('/monedex/dashboard')
      revalidatePath('/monedex/expenses')
    }

    return result
  } catch {
    return { ok: false, message: 'Error al liquidar el apartado' }
  }
}
