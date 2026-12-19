'use server'

import { unstable_noStore as noStore } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import { type ReserveItem } from '@/interfaces/reserve.interface'
import prisma from '@/lib/prisma'

export async function getReserves(): Promise<{
  ok: boolean
  reserves: ReserveItem[]
  totalSaved: number
}> {
  noStore()
  const user = await getUserSessionServer()

  if (!user) {
    return { ok: false, reserves: [], totalSaved: 0 }
  }

  try {
    const rows = await prisma.reserves.findMany({
      where: { is_active: true },
      include: {
        expense_categories: {
          select: { id: true, name: true }
        },
        reserve_movements: {
          include: {
            wallets: {
              select: { name: true }
            }
          },
          orderBy: [{ movement_date: 'desc' }, { created_at: 'desc' }],
          take: 25
        }
      },
      orderBy: { name: 'asc' }
    })

    const reserves: ReserveItem[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      targetAmount: row.target_amount,
      savedAmount: row.saved_amount,
      cycleLabel: row.cycle_label,
      expenseCategoryId: row.expense_categories.id,
      expenseCategoryName: row.expense_categories.name,
      movements: row.reserve_movements.map((m) => ({
        id: m.id,
        reserveId: m.reserve_id,
        type: m.type,
        amount: m.amount,
        note: m.note,
        walletId: m.wallet_id,
        walletName: m.wallets?.name ?? null,
        expenseId: m.expense_id,
        movementDateIso: m.movement_date.toISOString()
      }))
    }))

    const totalSaved = Math.round(
      reserves.reduce((sum, r) => sum + r.savedAmount, 0) * 100
    ) / 100

    return { ok: true, reserves, totalSaved }
  } catch {
    return { ok: false, reserves: [], totalSaved: 0 }
  }
}
