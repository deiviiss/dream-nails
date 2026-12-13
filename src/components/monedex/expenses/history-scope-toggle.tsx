'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type JSX } from 'react'
import { cn } from '@/lib/utils'

export default function HistoryScopeToggle(): JSX.Element {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  const isAllHistory = searchParams.get('scope') === 'all'

  const setScope = (allHistory: boolean): void => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', '1')
    if (allHistory) {
      params.set('scope', 'all')
    } else {
      params.delete('scope')
    }
    replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="inline-flex items-center rounded-lg bg-white/10 p-1 w-fit shrink-0">
      <button
        type="button"
        onClick={() => { setScope(false) }}
        className={cn(
          'px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors',
          !isAllHistory
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-white/80 hover:text-white'
        )}
      >
        Por mes
      </button>
      <button
        type="button"
        onClick={() => { setScope(true) }}
        className={cn(
          'px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors',
          isAllHistory
            ? 'bg-white text-slate-900 shadow-sm'
            : 'text-white/80 hover:text-white'
        )}
      >
        Todo el historial
      </button>
    </div>
  )
}
