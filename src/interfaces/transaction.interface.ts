export type TransactionType = 'INCOME' | 'EXPENSE'

export type TransactionFilterType = 'ALL' | TransactionType

export interface UnifiedTransaction {
  id: number
  type: TransactionType
  amount: number
  /** ISO 8601 string serialized from server */
  date: string
  name: string
  method: string
  category: {
    id: number
    name: string
  }
  wallet: {
    id: number
    name: string
  }
  placeName: string | null
}

export interface DayGroup {
  dayKey: string
  label: string
  netSubtotal: number
  items: UnifiedTransaction[]
}

export interface TimelinePeriodSummary {
  totalIncome: number
  totalExpense: number
  netFlow: number
}
