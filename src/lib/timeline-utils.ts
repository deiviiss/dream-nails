import {
  type DayGroup,
  type TimelinePeriodSummary,
  type UnifiedTransaction
} from '@/interfaces/transaction.interface'
import { capitalizeFirstLetter } from '@/lib/helpers'

/**
 * Formats a local Date into a YYYY-MM-DD key (used for "Hoy" / "Ayer" comparison).
 */
export function toLocalDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Extracts the stored calendar YYYY-MM-DD key from an ISO date string in UTC,
 * matching how Prisma/date inputs store date-only values (e.g. 2026-11-01T00:00:00.000Z).
 */
export function getLocalDayKey(isoDate: string): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10)
  }
  const year = parsed.getUTCFullYear()
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0')
  const day = String(parsed.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Formats a YYYY-MM-DD day key into 'Hoy', 'Ayer', or a short localized date (e.g. 'Vie, 4 Dic').
 */
export function formatDayLabel(dayKey: string, referenceDate: Date = new Date()): string {
  const todayKey = toLocalDayKey(referenceDate)
  if (dayKey === todayKey) {
    return 'Hoy'
  }

  const yesterday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 1
  )
  if (dayKey === toLocalDayKey(yesterday)) {
    return 'Ayer'
  }

  const parts = dayKey.split('-').map(Number)
  const year = parts[0]
  const month = parts[1]
  const day = parts[2]
  if (!year || !month || !day) {
    return dayKey
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day))
  const formatted = new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  }).format(utcDate)

  return capitalizeFirstLetter(formatted.replace('.', ''))
}

/**
 * Calculates total income, total expense, and net flow for a list of unified transactions.
 */
export function calculatePeriodSummary(
  transactions: UnifiedTransaction[]
): TimelinePeriodSummary {
  let totalIncome = 0
  let totalExpense = 0

  for (const tx of transactions) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount
    } else {
      totalExpense += tx.amount
    }
  }

  return {
    totalIncome,
    totalExpense,
    netFlow: totalIncome - totalExpense
  }
}

/**
 * Groups unified transactions by calendar day (YYYY-MM-DD) in descending order,
 * computing each day's net subtotal (income - expense).
 */
export function groupTransactionsByDay(
  transactions: UnifiedTransaction[],
  referenceDate: Date = new Date()
): DayGroup[] {
  const groupsMap = new Map<string, UnifiedTransaction[]>()

  for (const tx of transactions) {
    const dayKey = getLocalDayKey(tx.date)
    const existing = groupsMap.get(dayKey)
    if (existing) {
      existing.push(tx)
    } else {
      groupsMap.set(dayKey, [tx])
    }
  }

  const sortedKeys = Array.from(groupsMap.keys()).sort((a, b) => b.localeCompare(a))

  return sortedKeys.map((dayKey) => {
    const items = groupsMap.get(dayKey) ?? []
    let netSubtotal = 0

    for (const item of items) {
      netSubtotal += item.type === 'INCOME' ? item.amount : -item.amount
    }

    return {
      dayKey,
      label: formatDayLabel(dayKey, referenceDate),
      netSubtotal,
      items
    }
  })
}
