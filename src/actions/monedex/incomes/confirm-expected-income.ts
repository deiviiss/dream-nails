'use server'

import { revalidatePath } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import prisma from '@/lib/prisma'

export const confirmExpectedIncome = async (id: number): Promise<{ ok: boolean, message: string }> => {
  try {
    const user = await getUserSessionServer()

    if (!user) {
      return {
        ok: false,
        message: 'No autorizado'
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const income = await tx.income.findUnique({
        where: { id: Number(id) },
        select: {
          id: true,
          amount: true,
          wallet_id: true,
          is_expected: true
        }
      })

      if (!income || !income.is_expected) {
        return false
      }

      await tx.income.update({
        where: { id: income.id },
        data: { is_expected: false }
      })

      await tx.wallet.update({
        where: { id: income.wallet_id },
        data: { balance: { increment: income.amount } }
      })

      return true
    })

    if (!result) {
      return {
        ok: false,
        message: 'Ingreso esperado no encontrado o ya confirmado'
      }
    }

    revalidatePath('/monedex/incomes')
    revalidatePath('/monedex/budget')
    revalidatePath('/monedex/dashboard')
    revalidatePath('/monedex/analytics')

    return {
      ok: true,
      message: 'Cobro confirmado correctamente'
    }
  } catch {
    return {
      ok: false,
      message: 'Error al confirmar el cobro'
    }
  }
}
