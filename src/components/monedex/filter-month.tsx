'use client'

import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { type JSX } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

const months = [
  { id: 1, name: 'Enero' },
  { id: 2, name: 'Febrero' },
  { id: 3, name: 'Marzo' },
  { id: 4, name: 'Abril' },
  { id: 5, name: 'Mayo' },
  { id: 6, name: 'Junio' },
  { id: 7, name: 'Julio' },
  { id: 8, name: 'Agosto' },
  { id: 9, name: 'Septiembre' },
  { id: 10, name: 'Octubre' },
  { id: 11, name: 'Noviembre' },
  { id: 12, name: 'Diciembre' }
]

const now = new Date()
const isDecember = now.getMonth() === 11
const years = isDecember
  ? Array.from({ length: 4 }, (_, i) => now.getFullYear() + 1 - i)
  : Array.from({ length: 3 }, (_, i) => now.getFullYear() - i)

export default function FilterMonth(): JSX.Element {
  const filterParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  const currentMonth = Number(filterParams.get('month')) || new Date().getMonth() + 1
  const currentYear = Number(filterParams.get('year')) || new Date().getFullYear()

  const updateFilter = (month: string, year: string): void => {
    const params = new URLSearchParams(filterParams.toString())
    params.set('page', '1')
    params.set('month', month)
    params.set('year', year)
    replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <Select
        value={String(currentMonth)}
        onValueChange={(value) => { updateFilter(value, String(currentYear)) }}
      >
        <SelectTrigger
          aria-label="Seleccionar mes"
          className="h-9 w-[132px] bg-white text-slate-900 border-white/20 rounded-lg text-xs sm:text-sm font-medium shadow-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {months.map((month) => (
            <SelectItem key={month.id} value={String(month.id)}>
              {month.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={String(currentYear)}
        onValueChange={(value) => { updateFilter(String(currentMonth), value) }}
      >
        <SelectTrigger
          aria-label="Seleccionar año"
          className="h-9 w-[88px] bg-white text-slate-900 border-white/20 rounded-lg text-xs sm:text-sm font-medium shadow-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem key={year} value={String(year)}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
