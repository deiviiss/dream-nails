export type ReserveMovementTypeValue =
  | 'CONTRIBUTION'
  | 'SETTLEMENT'
  | 'SURPLUS_RETURN'

export type SurplusAction = 'RETURN_TO_WALLET' | 'KEEP_IN_RESERVE'

export interface ReserveMovementItem {
  id: number
  reserveId: number
  type: ReserveMovementTypeValue
  amount: number
  note: string | null
  walletId: number | null
  walletName: string | null
  expenseId: number | null
  movementDateIso: string
}

export interface ReserveItem {
  id: number
  name: string
  targetAmount: number
  savedAmount: number
  cycleLabel: string | null
  expenseCategoryId: number
  expenseCategoryName: string
  movements: ReserveMovementItem[]
}

export interface CreateUpdateReserveInput {
  id?: number
  name: string
  targetAmount: number
  cycleLabel?: string | null
  expenseCategoryId: number
}

export interface ContributeReserveInput {
  reserveId: number
  walletId: number
  amount: number
  date: string
  note?: string | null
}

export interface SettleReserveInput {
  reserveId: number
  actualAmount: number
  date: string
  walletId?: number | null
  surplusAction: SurplusAction
  note?: string | null
}

export interface ReserveActionResponse {
  ok: boolean
  message: string
}
