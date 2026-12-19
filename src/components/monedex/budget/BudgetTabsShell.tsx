'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type JSX, type ReactNode } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface BudgetTabsShellProps {
  reservesCount: number
  monthlyFilter?: ReactNode
  monthlyContent: ReactNode
  reservesContent: ReactNode
}

export function BudgetTabsShell({
  reservesCount,
  monthlyFilter,
  monthlyContent,
  reservesContent
}: BudgetTabsShellProps): JSX.Element {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  const activeTab = searchParams.get('tab') === 'reserves' ? 'reserves' : 'monthly'

  const handleTabChange = (nextTab: string): void => {
    const params = new URLSearchParams(searchParams.toString())
    if (nextTab === 'reserves') {
      params.set('tab', 'reserves')
    } else {
      params.delete('tab')
    }
    const queryString = params.toString()
    replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false })
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
        {monthlyFilter && (
          <div
            className={cn(
              'flex h-10 items-center text-monedex-secondary',
              activeTab !== 'monthly' && 'invisible pointer-events-none select-none'
            )}
            aria-hidden={activeTab !== 'monthly'}
          >
            {monthlyFilter}
          </div>
        )}

        <TabsList className="h-10 shrink-0 bg-white/10 p-1 rounded-xl sm:ml-auto">
          <TabsTrigger
            value="monthly"
            className="rounded-lg px-4 text-xs sm:text-sm text-white/80 data-[state=active]:bg-white data-[state=active]:text-slate-900"
          >
            Mensual
          </TabsTrigger>
          <TabsTrigger
            value="reserves"
            className="rounded-lg px-4 text-xs sm:text-sm text-white/80 data-[state=active]:bg-white data-[state=active]:text-slate-900"
          >
            Apartados ({reservesCount})
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="monthly" className="space-y-6 mt-0">
        {monthlyContent}
      </TabsContent>

      <TabsContent value="reserves" className="mt-0">
        {reservesContent}
      </TabsContent>
    </Tabs>
  )
}
