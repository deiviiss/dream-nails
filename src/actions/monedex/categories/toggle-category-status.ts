'use server'

import { revalidatePath } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import prisma from '@/lib/prisma'

export const toggleCategoryStatus = async (id: number) => {
  const user = await getUserSessionServer()

  if (!user) {
    return {
      ok: false,
      message: 'No autorizado'
    }
  }

  try {
    const existing = await prisma.expenseCategory.findUnique({
      where: { id },
      select: { is_active: true }
    })

    if (!existing) {
      return {
        ok: false,
        message: 'Categoría no encontrada'
      }
    }

    const updated = await prisma.expenseCategory.update({
      where: { id },
      data: {
        is_active: !existing.is_active,
        updated_at: new Date()
      }
    })

    revalidatePath('/monedex/categories')
    revalidatePath(`/monedex/categories/${id}`)
    revalidatePath('/monedex/expenses/create')
    revalidatePath('/monedex/budget')

    return {
      ok: true,
      isActive: updated.is_active,
      message: updated.is_active
        ? 'Categoría activada correctamente'
        : 'Categoría desactivada correctamente'
    }
  } catch (error) {
    return {
      ok: false,
      message: 'Error al cambiar el estado de la categoría'
    }
  }
}
