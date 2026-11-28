'use server'

import { unstable_noStore } from 'next/cache'
import { getUserSessionServer } from '@/actions'
import prisma from '@/lib/prisma'

export interface ConceptMetric {
  total: number
  count: number
}

export interface MonthlyAnalyticsItem {
  key: string
  label: string
  income: number
  expense: number
  net: number
  savingsRate: number
  savedToSavings: number
  daysInPeriod: number
  categories: Record<string, number>
  concepts: Record<string, ConceptMetric>
}

export interface BudgetMetaItem {
  name: string
  category: string
  amount: number
}

export interface AnalyticsDataResponse {
  ok: boolean
  message?: string
  months: MonthlyAnalyticsItem[]
  budgets: BudgetMetaItem[]
}

const MONTH_NAMES_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
]

function formatMonthLabel(key: string): string {
  const [yearStr, monthStr] = key.split('-')
  const monthIndex = Number(monthStr) - 1
  const shortName = MONTH_NAMES_ES[monthIndex] ?? monthStr
  return `${shortName} ${yearStr}`
}

function normalizeConceptName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return cleaned || 'sin concepto'
}

function getDaysInPeriod(key: string, now: Date): number {
  const [yearStr, monthStr] = key.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  if (key === currentKey) {
    return Math.max(1, now.getDate())
  }
  return new Date(year, month, 0).getDate()
}

export async function getAnalyticsData(): Promise<AnalyticsDataResponse> {
  unstable_noStore()
  const user = await getUserSessionServer()

  if (!user) {
    return {
      ok: false,
      message: 'No autorizado',
      months: [],
      budgets: []
    }
  }

  try {
    const [expenses, incomes, transfers, budgetCategories] = await Promise.all([
      prisma.expense.findMany({
        select: {
          amount: true,
          name: true,
          expense_date: true,
          expense_category: {
            select: { name: true }
          }
        },
        orderBy: { expense_date: 'asc' }
      }),
      prisma.income.findMany({
        select: {
          amount: true,
          income_date: true
        },
        orderBy: { income_date: 'asc' }
      }),
      prisma.transfer.findMany({
        select: {
          amount: true,
          transfer_date: true,
          fromWallet: { select: { type: true } },
          toWallet: { select: { type: true } }
        }
      }),
      prisma.budgetCategory.findMany({
        select: {
          name: true,
          amount: true,
          expense_category: { select: { name: true } }
        },
        orderBy: { amount: 'desc' }
      })
    ])

    const now = new Date()
    const monthMap = new Map<string, MonthlyAnalyticsItem>()

    const ensureMonth = (key: string): MonthlyAnalyticsItem => {
      const existing = monthMap.get(key)
      if (existing) return existing
      const created: MonthlyAnalyticsItem = {
        key,
        label: formatMonthLabel(key),
        income: 0,
        expense: 0,
        net: 0,
        savingsRate: 0,
        savedToSavings: 0,
        daysInPeriod: getDaysInPeriod(key, now),
        categories: {},
        concepts: {}
      }
      monthMap.set(key, created)
      return created
    }

    for (const inc of incomes) {
      const key = inc.income_date.toISOString().slice(0, 7)
      const entry = ensureMonth(key)
      entry.income += inc.amount
    }

    for (const exp of expenses) {
      const key = exp.expense_date.toISOString().slice(0, 7)
      const entry = ensureMonth(key)
      entry.expense += exp.amount

      const catName = exp.expense_category.name
      entry.categories[catName] = Number(((entry.categories[catName] ?? 0) + exp.amount).toFixed(2))

      const norm = normalizeConceptName(exp.name)
      const prev = entry.concepts[norm] ?? { total: 0, count: 0 }
      entry.concepts[norm] = {
        total: Number((prev.total + exp.amount).toFixed(2)),
        count: prev.count + 1
      }
    }

    for (const tr of transfers) {
      const key = tr.transfer_date.toISOString().slice(0, 7)
      const entry = ensureMonth(key)
      if (tr.toWallet.type === 'savings' && tr.fromWallet.type !== 'savings') {
        entry.savedToSavings += tr.amount
      } else if (tr.fromWallet.type === 'savings' && tr.toWallet.type !== 'savings') {
        entry.savedToSavings -= tr.amount
      }
    }

    const months = Array.from(monthMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((m) => {
        const income = Number(m.income.toFixed(2))
        const expense = Number(m.expense.toFixed(2))
        const net = Number((income - expense).toFixed(2))
        const savingsRate = income > 0 ? Number(((net / income) * 100).toFixed(1)) : 0
        const savedToSavings = Number(m.savedToSavings.toFixed(2))
        return {
          ...m,
          income,
          expense,
          net,
          savingsRate,
          savedToSavings
        }
      })

    const budgets: BudgetMetaItem[] = budgetCategories.map((b: { name: string, amount: number, expense_category: { name: string } }) => ({
      name: b.name,
      category: b.expense_category.name,
      amount: Number(b.amount.toFixed(2))
    }))

    return {
      ok: true,
      months,
      budgets
    }
  } catch {
    return {
      ok: false,
      message: 'Error al consultar los datos de analítica',
      months: [],
      budgets: []
    }
  }
}
