'use client'

import { clsx } from 'clsx'
import { AlertCircle, ArrowLeftRight, MoreHorizontal } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BiCategory } from 'react-icons/bi'
import { BsJournalText } from 'react-icons/bs'
import { FaMoneyBillWaveAlt } from 'react-icons/fa'
import { IoHomeOutline } from 'react-icons/io5'
import { TbCurrencyDollar, TbWallet } from 'react-icons/tb'
import { FloatingMenuButton } from '@/components/monedex/button-floating-menu'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

const primaryLinks = [
  { name: 'Inicio', href: '/monedex/dashboard', icon: IoHomeOutline },
  { name: 'Gastos', href: '/monedex/expenses', icon: TbCurrencyDollar },
  { name: 'Ingresos', href: '/monedex/incomes', icon: FaMoneyBillWaveAlt },
  { name: 'Presupuesto', href: '/monedex/budget', icon: TbWallet }
]

const secondaryLinks = [
  { name: 'Gastos sin Presupuesto', href: '/monedex/unbudgeted-expenses', icon: AlertCircle },
  { name: 'Transferencias', href: '/monedex/transfers', icon: ArrowLeftRight },
  { name: 'Categorías', href: '/monedex/categories', icon: BiCategory },
  { name: 'Diario', href: '/diary', icon: BsJournalText }
]

export default function NavLinks() {
  const pathname = usePathname()

  const hasActiveSecondary =
    secondaryLinks.some((link) => pathname === link.href) ||
    pathname === '/monedex/expenses'

  return (
    <>
      {primaryLinks.map((link) => {
        const LinkIcon = link.icon
        const isActive = pathname === link.href
        const isGastos = link.href === '/monedex/expenses'
        const isIngresos = link.href === '/monedex/incomes'
        const isPresupuesto = link.href === '/monedex/budget'
        return (
          <Link
            key={link.name}
            href={link.href}
            className={clsx(
              'w-full h-[52px] grow items-center justify-center gap-3 rounded-lg p-3 text-sm md:text-base font-medium transition-all duration-200 md:flex-none md:justify-start md:px-4',
              'text-monedex-light/80 hover:text-monedex-light ',
              {
                'bg-monedex-foreground/80 text-monedex-light shadow-sm': isActive,
                flex: !isGastos,
                'hidden md:flex': isGastos,
                'order-2 md:order-none': isIngresos,
                'order-4 md:order-none': isPresupuesto
              }
            )}
          >
            <LinkIcon className="w-5 h-5 md:w-6 md:h-6" />
            <p className="hidden md:block">{link.name}</p>
          </Link>
        )
      })}

      {/* Centered raised + button on mobile (Spendee style) */}
      <div className="flex items-center justify-center order-3 md:hidden">
        <FloatingMenuButton variant="bottom-nav" />
      </div>

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={clsx(
              'flex w-full h-[52px] grow items-center justify-center gap-3 rounded-lg p-3 text-sm md:text-base font-medium transition-all duration-200 md:flex-none md:justify-start md:px-4 order-5 md:order-none',
              'text-monedex-light/80 hover:text-monedex-light hover:bg-monedex-foreground/50',
              {
                'bg-monedex-secondary text-monedex-light shadow-sm': hasActiveSecondary
              }
            )}
          >
            <MoreHorizontal className="w-5 h-5 md:w-6 md:h-6" />
            <p className="hidden md:block">Más</p>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={12}
          collisionPadding={12}
          className="w-48"
        >
          <DropdownMenuItem asChild className="md:hidden">
            <Link
              href="/monedex/expenses"
              className={clsx('flex items-center gap-3 cursor-pointer', {
                'bg-monedex-secondary/20 text-monedex-secondary font-medium': pathname === '/monedex/expenses'
              })}
            >
              <TbCurrencyDollar className="w-5 h-5" />
              <span>Gastos</span>
            </Link>
          </DropdownMenuItem>
          {secondaryLinks.map((link) => {
            const LinkIcon = link.icon
            const isActive = pathname === link.href
            return (
              <DropdownMenuItem key={link.name} asChild>
                <Link
                  href={link.href}
                  className={clsx('flex items-center gap-3 cursor-pointer', {
                    'bg-monedex-secondary/20 text-monedex-secondary font-medium': isActive
                  })}
                >
                  <LinkIcon className="w-5 h-5" />
                  <span>{link.name}</span>
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
