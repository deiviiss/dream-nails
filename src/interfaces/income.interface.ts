export interface Income {
  id: number
  name: string
  amount: number
  method: string
  wallet_id: number
  incomeDate: Date
  incomeMonth: number
  incomeCategoryId: number
  isExpected?: boolean
  incomeCategory: IncomeCategory
  userId: number
}

export interface IncomeCategory {
  id: number
  name: string
}
