import { type Expense } from '@prisma/client'

export interface BudgetAlertInfo {
  categoryName: string
  status: 'normal' | 'warning' | 'covered' | 'exceeded' | 'unbudgeted'
  budgetAmount: number
  paidAmount: number
  spentPct: number
  difference: number
}

export interface StateExpense {
  ok?: boolean
  errors?: {
    name?: string[]
    amount?: string[]
    method?: string[]
    walletId?: string[]
    expenseDate?: string[]
    expenseMonth?: string[]
    categoryId?: string[]
    userId?: string[]
    placeId?: string[]
  }
  message?: string | null
  budgetAlert?: BudgetAlertInfo
}

export interface ExpenseWithCategory extends Expense {
  expense_category: {
    id: number
    name: string
  }
}

export interface ExpenseWithCategoryAndUserAndPlace extends ExpenseWithCategory {
  user: {
    email: string
    name: string | null
  }
  place: {
    name: string | null
  }
  wallet: {
    name: string
  }
}

export interface ExpenseForm {
  id: number
  name: string
  amount: number
  expense_date: Date
  expense_category_id: number
  place_id: number
  method: string
  wallet_id: number
  is_reconciled: boolean
}

export interface ExpenseCategory {
  id: number
  name: string
}
