'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getUserSessionServer } from '@/actions'
import {
  type CreateUpdateReserveInput,
  type ReserveActionResponse
} from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

const reserveSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(100),
  targetAmount: z.number().gt(0, 'La meta debe ser mayor a $0.'),
  cycleLabel: z.string().trim().max(50).nullable().optional(),
  expenseCategoryId: z.number().int().min(1, 'Selecciona una categoría de gasto.')
})

export async function createUpdateReserve(
  input: CreateUpdateReserveInput
): Promise<ReserveActionResponse> {
  const user = await getUserSessionServer()
  if (!user) {
    return { ok: false, message: 'No autorizado' }
  }
  const userId = Number(user.id)

  const parsed = reserveSchema.safeParse(input)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { ok: false, message: firstIssue?.message ?? 'Datos inválidos' }
  }

  const { id, name, targetAmount, cycleLabel, expenseCategoryId } = parsed.data
  const normalizedCycle = cycleLabel && cycleLabel.length > 0 ? cycleLabel : null

  try {
    if (id !== undefined) {
      const existing = await prisma.reserves.findUnique({
        where: { id },
        select: { id: true }
      })
      if (!existing) {
        return { ok: false, message: 'Apartado no encontrado' }
      }

      await prisma.reserves.update({
        where: { id },
        data: {
          name,
          target_amount: targetAmount,
          cycle_label: normalizedCycle,
          expense_category_id: expenseCategoryId,
          updated_at: new Date()
        }
      })

      revalidatePath('/monedex/budget')
      return { ok: true, message: 'Apartado actualizado correctamente' }
    }

    await prisma.reserves.create({
      data: {
        name,
        target_amount: targetAmount,
        saved_amount: 0,
        cycle_label: normalizedCycle,
        expense_category_id: expenseCategoryId,
        user_id: userId
      }
    })

    revalidatePath('/monedex/budget')
    return { ok: true, message: 'Apartado creado correctamente' }
  } catch {
    return { ok: false, message: 'Error al guardar el apartado' }
  }
}
