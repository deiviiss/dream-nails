'use server'

import { unstable_noStore } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import prisma from '@/lib/prisma'

const messages = {
  success: 'Budget summary retrieved successfully',
  error: 'Error getting budget summary'
}

interface BudgetSummaryParams {
  month: number
  year?: number
}

export const getBudgetSummary = async ({
  month,
  year
}: BudgetSummaryParams) => {
  unstable_noStore()
  const user = await getUserSessionServer()

  if (!user) {
    return {
      ok: false,
      message: messages.error
    }
  }

  const startDateBalance = new Date('2024-12-01')
  const currentYear = year || new Date().getFullYear()

  // Get expenses for the specified month to calculate paid amounts [startOfMonth, startOfNextMonth)
  const startDateExpensesBadge = new Date(Date.UTC(currentYear, month - 1, 1, 0, 0, 0, 0))
  const endDateExpensesBadge = new Date(Date.UTC(currentYear, month, 1, 0, 0, 0, 0))

  try {
    // Get all expenses for the month grouped by expense_category_id
    const expensesByCategory = await prisma.expense.groupBy({
      by: ['expense_category_id'],
      where: {
        expense_date: {
          gte: startDateExpensesBadge,
          lt: endDateExpensesBadge
        }
      },
      _sum: {
        amount: true
      }
    })

    // Get all budget categories with their expense category relationships
    const budgetCategories = await (prisma.budgetCategory).findMany({
      where: {
        // Note: We need to add user_id to BudgetCategory model for multi-user support
        // For now, we'll get all categories
      },
      include: {
        expense_category: true
      }
    })

    if (budgetCategories.length === 0) {
      return {
        ok: true,
        message: messages.success,
        budgetCategories: [],
        globalSummary: {
          totalBudget: 0,
          totalPaid: 0,
          totalPending: 0,
          totalExceeded: 0,
          totalExpectedIncome: 0,
          balanceTotal: 0
        }
      }
    }

    const walletSummaryDb = await prisma.wallet.findMany({
      select: {
        id: true,
        name: true,
        balance: true,
        physical: true,
        type: true,
        excludeFromBalance: true,
        incomes: {
          where: {
            is_expected: false,
            income_date: {
              gte: startDateBalance
            }
          },
          select: {
            amount: true
          }
        },
        expenses: {
          where: {
            expense_date: {
              gte: startDateBalance
            }
          },
          select: {
            amount: true
          }
        },
        incomingTransfers: {
          where: {
            transfer_date: {
              gte: startDateBalance
            }
          },
          select: {
            amount: true
          }
        },
        outgoingTransfers: {
          where: {
            transfer_date: {
              gte: startDateBalance
            }
          },
          select: {
            amount: true
          }
        }
      }
    })

    // Calculate total
    let totalBalanceGlobal = 0

    walletSummaryDb.forEach(wallet => {
      if (!wallet.excludeFromBalance) {
        const totalIncome = wallet.incomes.reduce((sum, i) => sum + i.amount, 0)
        const totalExpenses = wallet.expenses.reduce((sum, e) => sum + e.amount, 0)
        const totalIncomingTransfers = wallet.incomingTransfers.reduce((sum, t) => sum + t.amount, 0)
        const totalOutgoingTransfers = wallet.outgoingTransfers.reduce((sum, t) => sum + t.amount, 0)
        const balance = totalIncome - totalExpenses + totalIncomingTransfers - totalOutgoingTransfers
        totalBalanceGlobal += balance
      }
    })

    const balanceTotal = totalBalanceGlobal

    // Calculate budget vs actual for each category
    const budgetCategoriesWithCalculations = budgetCategories.map((category: any) => {
      // Find the total expenses for this budget category's expense category
      const categoryExpenses = expensesByCategory.find(
        (expenseGroup: any) => expenseGroup.expense_category_id === category.expense_category_id
      )

      const paidAmount = categoryExpenses ? (categoryExpenses._sum.amount || 0) : 0

      const difference = category.amount - paidAmount
      const differencePercentage = category.amount > 0 ? (difference / category.amount) * 100 : 0

      return {
        id: category.id,
        name: category.name,
        budgetAmount: category.amount,
        paidAmount,
        difference,
        differencePercentage,
        expenseCategoryId: category.expense_category_id,
        expenseCategoryName: category.expense_category.name
      }
    })

    // Calculate global summary
    const totalBudget = budgetCategories.reduce((total, category) => total + category.amount, 0)
    const totalPaid = budgetCategoriesWithCalculations.reduce((total, category) => total + category.paidAmount, 0)
    const totalPending = budgetCategoriesWithCalculations.reduce(
      (total, category) => total + Math.max(category.budgetAmount - category.paidAmount, 0),
      0
    )
    const totalExceeded = budgetCategoriesWithCalculations.reduce(
      (total, category) => total + Math.max(category.paidAmount - category.budgetAmount, 0),
      0
    )

    const expectedIncomesAgg = await prisma.income.aggregate({
      where: {
        is_expected: true,
        income_date: {
          gte: startDateExpensesBadge,
          lt: endDateExpensesBadge
        }
      },
      _sum: {
        amount: true
      }
    })
    const totalExpectedIncome = expectedIncomesAgg._sum.amount || 0

    const globalSummary = {
      totalBudget,
      totalPaid,
      totalPending,
      totalExceeded,
      totalExpectedIncome,
      balanceTotal
    }

    return {
      ok: true,
      message: messages.success,
      budgetCategories: budgetCategoriesWithCalculations,
      globalSummary
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error getting budget summary:', error)
    return {
      ok: false,
      message: messages.error
    }
  }
}
