export type BudgetStatus = 'normal' | 'warning' | 'covered' | 'exceeded'

export interface BudgetStatusResult {
  status: BudgetStatus
  spentPct: number
  difference: number
}

/**
 * Evaluates a budget category status purely by percentage thresholds so that
 * one-time monthly bills paid at 100% are treated as 'covered' rather than
 * triggering false pace alerts.
 */
export function getBudgetCategoryStatus(
  budgetAmount: number,
  paidAmount: number
): BudgetStatusResult {
  const difference = budgetAmount - paidAmount
  const spentPct = budgetAmount > 0 ? (paidAmount / budgetAmount) * 100 : 0

  if (budgetAmount <= 0) {
    return { status: paidAmount > 0 ? 'exceeded' : 'normal', spentPct: 0, difference }
  }

  if (Math.abs(difference) < 0.01) {
    return { status: 'covered', spentPct: 100, difference: 0 }
  }

  if (difference < 0) {
    return { status: 'exceeded', spentPct, difference }
  }

  if (spentPct >= 80) {
    return { status: 'warning', spentPct, difference }
  }

  return { status: 'normal', spentPct, difference }
}
