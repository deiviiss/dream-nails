'use server'

import { unstable_noStore as noStore } from 'next/cache'
import { type UnifiedTransaction } from '@/interfaces/transaction.interface'
import prisma from '@/lib/prisma'

interface GetMonthlyTransactionsParams {
  month: number
  year: number
}

/**
 * Fetches all expenses and confirmed incomes for a given month/year,
 * normalized into a single descending chronological list.
 */
export async function getMonthlyTransactions({
  month,
  year
}: GetMonthlyTransactionsParams): Promise<UnifiedTransaction[]> {
  noStore()

  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0))
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))

  const [expenses, incomes] = await Promise.all([
    prisma.expense.findMany({
      where: {
        expense_month: { equals: month },
        expense_date: { gte: startDate, lte: endDate }
      },
      include: {
        expense_category: {
          select: { id: true, name: true }
        },
        wallet: {
          select: { id: true, name: true }
        },
        place: {
          select: { name: true }
        }
      },
      orderBy: [{ expense_date: 'desc' }, { created_at: 'desc' }]
    }),
    prisma.income.findMany({
      where: {
        is_expected: false,
        income_month: { equals: month },
        income_date: { gte: startDate, lte: endDate }
      },
      include: {
        income_category: {
          select: { id: true, name: true }
        },
        wallet: {
          select: { id: true, name: true }
        }
      },
      orderBy: [{ income_date: 'desc' }, { created_at: 'desc' }]
    })
  ])

  const normalizedExpenses: UnifiedTransaction[] = expenses.map((expense) => ({
    id: expense.id,
    type: 'EXPENSE',
    amount: expense.amount,
    date: expense.expense_date.toISOString(),
    name: expense.name,
    method: expense.method,
    category: {
      id: expense.expense_category.id,
      name: expense.expense_category.name
    },
    wallet: {
      id: expense.wallet.id,
      name: expense.wallet.name
    },
    placeName: expense.place?.name ?? null
  }))

  const normalizedIncomes: UnifiedTransaction[] = incomes.map((income) => ({
    id: income.id,
    type: 'INCOME',
    amount: income.amount,
    date: income.income_date.toISOString(),
    name: income.name,
    method: income.method,
    category: {
      id: income.income_category.id,
      name: income.income_category.name
    },
    wallet: {
      id: income.wallet.id,
      name: income.wallet.name
    },
    placeName: null
  }))

  return [...normalizedExpenses, ...normalizedIncomes].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )
}
