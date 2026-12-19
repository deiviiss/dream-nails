'use server'

import { revalidatePath } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import { type ReserveActionResponse } from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

export async function deleteReserve(
  reserveId: number
): Promise<ReserveActionResponse> {
  const user = await getUserSessionServer()
  if (!user) {
    return { ok: false, message: 'No autorizado' }
  }

  try {
    const reserve = await prisma.reserves.findUnique({
      where: { id: reserveId },
      include: {
        _count: {
          select: { reserve_movements: true }
        }
      }
    })

    if (!reserve) {
      return { ok: false, message: 'Apartado no encontrado' }
    }

    if (reserve.saved_amount > 0.005) {
      return {
        ok: false,
        message: 'Liquida el apartado ($0.00) antes de eliminarlo'
      }
    }

    if (reserve._count.reserve_movements > 0) {
      await prisma.reserves.update({
        where: { id: reserve.id },
        data: { is_active: false, updated_at: new Date() }
      })
    } else {
      await prisma.reserves.delete({
        where: { id: reserve.id }
      })
    }

    revalidatePath('/monedex/budget')
    return { ok: true, message: 'Apartado eliminado correctamente' }
  } catch {
    return { ok: false, message: 'Error al eliminar el apartado' }
  }
}
