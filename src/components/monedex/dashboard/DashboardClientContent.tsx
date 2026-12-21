'use client'

import { type WalletType } from '@prisma/client'
import { Check, Eye, EyeOff, Lock, Wallet } from 'lucide-react'
import { useMemo, useState, type JSX, type ReactNode } from 'react'
import { DailyTimelineSection } from '@/components/monedex/dashboard/DailyTimelineSection'
import { type UnifiedTransaction } from '@/interfaces/transaction.interface'
import { formatCurrency } from '@/lib/helpers'
import { cn } from '@/lib/utils'

interface WalletSummaryItem {
  id: number
  name: string
  balance: number
  excludeFromBalance: boolean
  change: {
    value: number
    label: string
  }
  difference: number
  differencePercentage: number
  physical: number
  type: WalletType
}

interface GlobalSummaryItem {
  totalBalance: number
  change: {
    value: number
    label: string
  }
  difference: number
  differencePercentage: number
  physical: number
}

interface DashboardClientContentProps {
  walletsSummary: WalletSummaryItem[]
  globalSummary: GlobalSummaryItem
  transactions: UnifiedTransaction[]
  isAdmin: boolean
  periodHeader?: ReactNode
}

export function DashboardClientContent({
  walletsSummary,
  globalSummary,
  transactions,
  isAdmin,
  periodHeader
}: DashboardClientContentProps): JSX.Element {
  const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null)
  const [showHiddenWallets, setShowHiddenWallets] = useState(false)
  const [showReconciliation, setShowReconciliation] = useState(false)
  const [revealedWalletIds, setRevealedWalletIds] = useState<number[]>([])
  const [hiddenAccountIds, setHiddenAccountIds] = useState<number[]>(() =>
    walletsSummary.filter((w) => !w.excludeFromBalance).map((w) => w.id)
  )
  const [hideTotalAmount, setHideTotalAmount] = useState(true)
  const [revealSavingsTotal, setRevealSavingsTotal] = useState(false)

  const hiddenWallets = useMemo(
    () => walletsSummary.filter((w) => w.excludeFromBalance),
    [walletsSummary]
  )
  const activeWallets = useMemo(
    () => walletsSummary.filter((w) => !w.excludeFromBalance),
    [walletsSummary]
  )
  const hiddenWalletsCount = hiddenWallets.length

  const visibleWallets = useMemo(
    () => (showHiddenWallets ? hiddenWallets : activeWallets),
    [hiddenWallets, activeWallets, showHiddenWallets]
  )

  const savingsSummary = useMemo(() => {
    const totalBalance = hiddenWallets.reduce((sum, w) => sum + w.balance, 0)
    const physical = hiddenWallets.reduce((sum, w) => sum + w.physical, 0)
    const difference = hiddenWallets.reduce((sum, w) => sum + w.difference, 0)
    const differencePercentage = totalBalance !== 0 ? (difference / totalBalance) * 100 : 0
    return { totalBalance, physical, difference, differencePercentage }
  }, [hiddenWallets])

  const handleToggleSavingsMode = (): void => {
    setShowHiddenWallets((prev) => {
      if (prev) {
        setRevealedWalletIds([])
        setRevealSavingsTotal(false)
      }
      return !prev
    })
    setSelectedWalletId(null)
  }

  const handleToggleWallet = (walletId: number): void => {
    setSelectedWalletId((current) => (current === walletId ? null : walletId))
  }

  const handleToggleReveal = (walletId: number): void => {
    setRevealedWalletIds((prev) =>
      prev.includes(walletId) ? prev.filter((id) => id !== walletId) : [...prev, walletId]
    )
  }

  const handleToggleAccountHide = (walletId: number): void => {
    setHiddenAccountIds((prev) =>
      prev.includes(walletId) ? prev.filter((id) => id !== walletId) : [...prev, walletId]
    )
  }

  const allAccountsHidden =
    hideTotalAmount && activeWallets.every((w) => hiddenAccountIds.includes(w.id))

  const allSavingsHidden =
    !revealSavingsTotal &&
    hiddenWallets.every((w) => !revealedWalletIds.includes(w.id))

  const isAllHidden = showHiddenWallets ? allSavingsHidden : allAccountsHidden

  const handleToggleAllAmounts = (): void => {
    if (showHiddenWallets) {
      const nextReveal = allSavingsHidden
      setRevealSavingsTotal(nextReveal)
      setRevealedWalletIds(nextReveal ? hiddenWallets.map((w) => w.id) : [])
      return
    }
    const nextHide = !allAccountsHidden
    setHideTotalAmount(nextHide)
    setHiddenAccountIds(nextHide ? activeWallets.map((w) => w.id) : [])
  }

  const handleToggleReconciliation = (): void => {
    const nextShow = !showReconciliation
    setShowReconciliation(nextShow)
    if (nextShow) {
      if (showHiddenWallets) {
        setRevealSavingsTotal(true)
        setRevealedWalletIds(hiddenWallets.map((w) => w.id))
      } else {
        setHideTotalAmount(false)
        setHiddenAccountIds([])
      }
    }
  }

  const renderReconciliationLine = (
    physical: number,
    difference: number,
    differencePercentage: number
  ): JSX.Element => {
    const isConciliated = difference === 0 && differencePercentage === 0
    const isPositive = difference > 0 || (difference === 0 && differencePercentage > 0)
    const sign = isPositive ? '+' : '-'

    return (
      <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
        <div className="text-slate-500 truncate">
          Físico: {formatCurrency(physical)}
        </div>
        {isConciliated
          ? (
            <div className="inline-flex items-center gap-0.5 font-medium text-emerald-600">
              <Check className="w-3 h-3" />
              <span>Conciliado</span>
            </div>
            )
          : (
            <div className={cn('font-medium truncate', isPositive ? 'text-emerald-600' : 'text-rose-600')}>
              Dif: {sign}{formatCurrency(Math.abs(difference))} ({isPositive ? '+' : ''}{differencePercentage.toFixed(1)}%)
            </div>
            )}
      </div>
    )
  }

  return (
    <>
      {/* Compact Wallet Strip (Option A) */}
      <div className="mt-4 space-y-2">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={handleToggleAllAmounts}
              className="inline-flex items-center gap-1 text-white/80 hover:text-white transition-colors"
            >
              {isAllHidden
                ? <Eye className="w-3.5 h-3.5" />
                : <EyeOff className="w-3.5 h-3.5" />}
              <span>{isAllHidden ? 'Mostrar montos' : 'Ocultar montos'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleReconciliation}
              className="text-white/80 hover:text-white underline underline-offset-2 transition-colors"
            >
              {showReconciliation ? 'Ocultar conciliación' : 'Ver conciliación'}
            </button>
            {hiddenWalletsCount > 0 && (
              <button
                type="button"
                onClick={handleToggleSavingsMode}
                className="inline-flex items-center gap-1 text-white/80 hover:text-white transition-colors"
              >
                {showHiddenWallets
                  ? (
                    <>
                      <Wallet className="w-3 h-3" />
                      <span>Ver cuentas</span>
                    </>
                    )
                  : (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>Ahorro ({hiddenWalletsCount})</span>
                    </>
                    )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {/* Total / Total Ahorro Card */}
          {showHiddenWallets
            ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => { setSelectedWalletId(null) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedWalletId(null)
                  }
                }}
                className={cn(
                  'text-left rounded-xl border bg-white text-slate-900 p-3 transition-all shadow-sm cursor-pointer select-none',
                  selectedWalletId === null
                    ? 'border-monedex-tertiary ring-2 ring-monedex-tertiary/40'
                    : 'border-slate-200 hover:border-monedex-tertiary/50'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-slate-500">Total Ahorro</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setRevealSavingsTotal((prev) => !prev)
                    }}
                    aria-label={revealSavingsTotal ? 'Ocultar Total Ahorro' : 'Mostrar Total Ahorro'}
                    className="text-slate-400 hover:text-slate-700 shrink-0"
                  >
                    {revealSavingsTotal
                      ? <Eye className="w-3.5 h-3.5" />
                      : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {revealSavingsTotal ? formatCurrency(savingsSummary.totalBalance) : '••••••'}
                </div>
                {showReconciliation &&
                  revealSavingsTotal &&
                  renderReconciliationLine(
                    savingsSummary.physical,
                    savingsSummary.difference,
                    savingsSummary.differencePercentage
                  )}
              </div>
              )
            : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => { setSelectedWalletId(null) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedWalletId(null)
                  }
                }}
                className={cn(
                  'text-left rounded-xl border bg-white text-slate-900 p-3 transition-all shadow-sm cursor-pointer select-none',
                  selectedWalletId === null
                    ? 'border-monedex-tertiary ring-2 ring-monedex-tertiary/40'
                    : 'border-slate-200 hover:border-monedex-tertiary/50'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-slate-500">Total</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setHideTotalAmount((prev) => !prev)
                    }}
                    aria-label={hideTotalAmount ? 'Mostrar Total' : 'Ocultar Total'}
                    className="text-slate-400 hover:text-slate-700 shrink-0"
                  >
                    {hideTotalAmount
                      ? <EyeOff className="w-3.5 h-3.5" />
                      : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {hideTotalAmount ? '••••••' : formatCurrency(globalSummary.totalBalance)}
                </div>
                {showReconciliation &&
                  !hideTotalAmount &&
                  renderReconciliationLine(
                    globalSummary.physical,
                    globalSummary.difference,
                    globalSummary.differencePercentage
                  )}
              </div>
              )}

          {/* Individual Wallet Chips */}
          {visibleWallets.map((wallet) => {
            const isSelected = selectedWalletId === wallet.id
            const isMasked = wallet.excludeFromBalance
              ? !revealedWalletIds.includes(wallet.id)
              : hiddenAccountIds.includes(wallet.id)

            return (
              <div
                key={wallet.id}
                role="button"
                tabIndex={0}
                onClick={() => { handleToggleWallet(wallet.id) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleToggleWallet(wallet.id)
                  }
                }}
                className={cn(
                  'text-left rounded-xl border bg-white text-slate-900 p-3 transition-all shadow-sm cursor-pointer select-none',
                  isSelected
                    ? 'border-monedex-tertiary ring-2 ring-monedex-tertiary/40'
                    : 'border-slate-200 hover:border-monedex-tertiary/50'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-slate-500 truncate">{wallet.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (wallet.excludeFromBalance) {
                        handleToggleReveal(wallet.id)
                      } else {
                        handleToggleAccountHide(wallet.id)
                      }
                    }}
                    aria-label={isMasked ? `Mostrar ${wallet.name}` : `Ocultar ${wallet.name}`}
                    className="text-slate-400 hover:text-slate-700 shrink-0"
                  >
                    {isMasked
                      ? <EyeOff className="w-3.5 h-3.5" />
                      : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="text-base font-bold tabular-nums mt-0.5">
                  {isMasked ? '••••••' : formatCurrency(wallet.balance)}
                </div>

                {showReconciliation &&
                  !isMasked &&
                  renderReconciliationLine(
                    wallet.physical,
                    wallet.difference,
                    wallet.differencePercentage
                  )}
              </div>
            )
          })}
        </div>
      </div>

      {periodHeader}

      <DailyTimelineSection
        transactions={transactions}
        wallets={walletsSummary.map((w) => ({ id: w.id, name: w.name }))}
        selectedWalletId={selectedWalletId}
        onSelectWallet={setSelectedWalletId}
        isAdmin={isAdmin}
      />
    </>
  )
}
