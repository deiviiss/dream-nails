'use client'

import { type WalletType } from '@prisma/client'
import { Check, Eye, EyeOff, Lock } from 'lucide-react'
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

  const hiddenWalletsCount = useMemo(
    () => walletsSummary.filter((w) => w.excludeFromBalance).length,
    [walletsSummary]
  )

  const visibleWallets = useMemo(
    () => walletsSummary.filter((w) => !w.excludeFromBalance || showHiddenWallets),
    [walletsSummary, showHiddenWallets]
  )

  const handleToggleWallet = (walletId: number): void => {
    setSelectedWalletId((current) => (current === walletId ? null : walletId))
  }

  const handleToggleReveal = (walletId: number): void => {
    setRevealedWalletIds((prev) =>
      prev.includes(walletId) ? prev.filter((id) => id !== walletId) : [...prev, walletId]
    )
  }

  const renderReconciliationLine = (
    physical: number,
    differencePercentage: number
  ): JSX.Element => {
    const isConciliated = differencePercentage === 0
    const isPositive = differencePercentage > 0

    return (
      <div
        className={cn(
          'mt-1 flex items-center gap-1 text-[11px] tabular-nums truncate',
          isConciliated
            ? 'text-emerald-600'
            : isPositive
              ? 'text-emerald-600'
              : 'text-rose-600'
        )}
      >
        <span className="truncate">Físico: {formatCurrency(physical)}</span>
        <span>·</span>
        {isConciliated
          ? (
            <span className="inline-flex items-center gap-0.5 font-medium shrink-0">
              <Check className="w-3 h-3" />
            </span>
            )
          : (
            <span className="font-medium shrink-0">
              {isPositive ? '+' : ''}
              {differencePercentage.toFixed(1)}%
            </span>
            )}
      </div>
    )
  }

  return (
    <>
      {/* Compact Wallet Strip (Option A) */}
      <div className="mt-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-white/80">
            Cuentas (clic para filtrar movimientos)
          </span>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => { setShowReconciliation((prev) => !prev) }}
              className="text-white/80 hover:text-white underline underline-offset-2 transition-colors"
            >
              {showReconciliation ? 'Ocultar conciliación' : 'Ver conciliación'}
            </button>
            {hiddenWalletsCount > 0 && (
              <button
                type="button"
                onClick={() => { setShowHiddenWallets((prev) => !prev) }}
                className="inline-flex items-center gap-1 text-white/80 hover:text-white transition-colors"
              >
                <Lock className="w-3 h-3" />
                <span>
                  {showHiddenWallets ? 'Ocultar ahorro' : `Ahorro (${hiddenWalletsCount})`}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {/* Total Card */}
          <button
            type="button"
            onClick={() => { setSelectedWalletId(null) }}
            className={cn(
              'text-left rounded-xl border bg-white text-slate-900 p-3 transition-all shadow-sm',
              selectedWalletId === null
                ? 'border-monedex-tertiary ring-2 ring-monedex-tertiary/40'
                : 'border-slate-200 hover:border-monedex-tertiary/50'
            )}
          >
            <div className="text-xs text-slate-500">Total</div>
            <div className="text-base font-bold tabular-nums mt-0.5">
              {formatCurrency(globalSummary.totalBalance)}
            </div>
            {showReconciliation &&
              renderReconciliationLine(
                globalSummary.physical,
                globalSummary.differencePercentage
              )}
          </button>

          {/* Individual Wallet Chips */}
          {visibleWallets.map((wallet) => {
            const isSelected = selectedWalletId === wallet.id
            const isMasked =
              wallet.excludeFromBalance && !revealedWalletIds.includes(wallet.id)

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
                  {wallet.excludeFromBalance && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleToggleReveal(wallet.id)
                      }}
                      aria-label={isMasked ? `Mostrar ${wallet.name}` : `Ocultar ${wallet.name}`}
                      className="text-slate-400 hover:text-slate-700 shrink-0"
                    >
                      {isMasked
                        ? <EyeOff className="w-3.5 h-3.5" />
                        : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                <div className="text-base font-bold tabular-nums mt-0.5">
                  {isMasked ? '••••••' : formatCurrency(wallet.balance)}
                </div>

                {showReconciliation &&
                  !isMasked &&
                  renderReconciliationLine(wallet.physical, wallet.differencePercentage)}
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
