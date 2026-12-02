'use server'

import { unstable_noStore } from 'next/cache'
import prisma from '@/lib/prisma'

export interface ExpectedIncomeItem {
  id: number
  name: string
  amount: number
  incomeDate: Date
  categoryName: string
  walletName: string
}

export async function fetchExpectedIncomes(month: number, year?: number): Promise<ExpectedIncomeItem[]> {
  unstable_noStore()
  const currentMonth = month || new Date().getMonth() + 1
  const currentYear = year || new Date().getFullYear()

  const startDate = new Date(Date.UTC(currentYear, currentMonth - 1, 1, 0, 0, 0, 0))
  const endDate = new Date(Date.UTC(currentYear, currentMonth, 1, 0, 0, 0, 0))

  try {
    const items = await prisma.income.findMany({
      where: {
        is_expected: true,
        income_date: {
          gte: startDate,
          lt: endDate
        }
      },
      select: {
        id: true,
        name: true,
        amount: true,
        income_date: true,
        income_category: { select: { name: true } },
        wallet: { select: { name: true } }
      },
      orderBy: { income_date: 'asc' }
    })

    return items.map((item) => ({
      id: item.id,
      name: item.name,
      amount: item.amount,
      incomeDate: item.income_date,
      categoryName: item.income_category.name,
      walletName: item.wallet.name
    }))
  } catch {
    return []
  }
}
