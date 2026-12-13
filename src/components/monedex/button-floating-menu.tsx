'use client'

import { Plus } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { BudgetModal } from '@/components/monedex/budget/BudgetModal'
import { TransferModal } from '@/components/monedex/transfers/TransferModal'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

const menuItems = [
  { label: 'Crear gasto', path: '/monedex/expenses/create' },
  { label: 'Crear ingreso', path: '/monedex/incomes/create' },
  { label: 'Crear presupuesto', path: '/monedex/budget', action: 'modal-budget' },
  { label: 'Crear transferencia', path: '/monedex/transfers', action: 'modal-transfer' },
  { label: 'Crear categoría', path: '/monedex/categories/create' }
]

export function FloatingMenuButton({
  variant = 'fab'
}: {
  variant?: 'fab' | 'bottom-nav'
} = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false)
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false)

  const models = ['expenses', 'incomes', 'places', 'categories']

  const pathParts = pathname.split('/')

  const isHidden =
    variant === 'fab' &&
    pathParts[1] === 'monedex' &&
    models.includes(pathParts[2]) &&
    pathParts.length > 3

  if (isHidden) {
    return null
  }

  const handleItemClick = (path: string, action?: string) => {
    if (action === 'modal-budget') {
      setIsBudgetModalOpen(true)
    } else if (action === 'modal-transfer') {
      setIsTransferModalOpen(true)
    } else {
      router.push(path)
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="default"
          size="icon"
          className={
            variant === 'bottom-nav'
              ? 'h-12 w-12 -mt-8 rounded-full bg-monedex-tertiary text-monedex-light shadow-lg ring-4 ring-monedex-primary hover:bg-monedex-secondary focus-visible:ring-0 focus-visible:ring-ring focus-visible:ring-offset-0 outline-none'
              : 'h-14 w-14 rounded-full bg-monedex-tertiary text-monedex-light shadow-lg hover:bg-monedex-secondary focus-visible:ring-0 focus-visible:ring-ring focus-visible:ring-offset-0 outline-none'
          }
          aria-label="Abrir menú de creación"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={variant === 'bottom-nav' ? 'center' : 'end'}
        side={variant === 'bottom-nav' ? 'top' : undefined}
        sideOffset={variant === 'bottom-nav' ? 12 : undefined}
        className={variant === 'bottom-nav' ? undefined : 'mr-2'}
      >
        {menuItems.map((item) => (
          <DropdownMenuItem
            key={item.path}
            onSelect={() => { handleItemClick(item.path, item.action) }}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>

      {/* Budget Modal */}
      <BudgetModal
        open={isBudgetModalOpen}
        onOpenChange={setIsBudgetModalOpen}
      />

      <TransferModal
        open={isTransferModalOpen}
        onOpenChange={setIsTransferModalOpen}
      />
    </DropdownMenu>
  )
}
