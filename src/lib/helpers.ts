import { type SalonService } from '@prisma/client'

import { type GroupedServices } from '@/interfaces/Props'

export const formatDateToLocal = (
  dateStr: string,
  locale: string = 'es-MX'
): string => {
  const date = new Date(dateStr)
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }
  const formatter = new Intl.DateTimeFormat(locale, options)
  return formatter.format(date)
}

export const getDayName = (
  dateStr: string,
  locale: string = 'es-MX'
): string => {
  const date = new Date(dateStr)
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
  return capitalizeFirstLetter(formatter.format(date))
}

export const formatDateToYYYYMMDD = (date: Date): string => {
  const currentDate = new Date(date)
  const year = currentDate.getFullYear()
  const month = (currentDate.getMonth() + 1).toString().padStart(2, '0')
  const day = currentDate.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns the UTC half-open range [startOfMonth, startOfNextMonth) for a 1-indexed month.
 * Use with Prisma `{ gte: startDate, lt: endDate }`.
 */
export const getMonthDateRangeUTC = (
  year: number,
  month: number
): { startDate: Date, endDate: Date } => {
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0))
  const endDate = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0))
  return { startDate, endDate }
}

export const formatMethod = (methodStr: string): string => {
  if (methodStr === 'credit') {
    return 'Crédito'
  }
  if (methodStr === 'cash') {
    return 'Efectivo'
  }

  if (methodStr === 'debit') {
    return 'Débito'
  }
  return 'Por definir'
}

export const formatWithRelation = (withRelation: boolean): string => {
  if (!withRelation) {
    return 'No'
  }

  return 'Sí'
}

export const groupServicesByCategory = (
  salonServices: SalonService[]
): GroupedServices => {
  const groupedServices: GroupedServices = {}

  salonServices.forEach((service) => {
    const category = service.category
    if (typeof groupedServices[category] === 'undefined') {
      groupedServices[category] = []
    }
    groupedServices[category].push(service)
  })

  return groupedServices
}

export const formatCurrency = (amount: number): string => {
  return amount.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN'
  })
}

export const generatePagination = (currentPage: number, totalPages: number) => {
  // If the total number of pages is 7 or less,
  // display all pages without any ellipsis.
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  // If the current page is among the first 3 pages,
  // show the first 3, an ellipsis, and the last 2 pages.
  if (currentPage <= 3) {
    return [1, 2, 3, '...', totalPages - 1, totalPages]
  }

  // If the current page is among the last 3 pages,
  // show the first 2, an ellipsis, and the last 3 pages.
  if (currentPage >= totalPages - 2) {
    return [1, 2, '...', totalPages - 2, totalPages - 1, totalPages]
  }

  // If the current page is somewhere in the middle,
  // show the first page, an ellipsis, the current page and its neighbors,
  // another ellipsis, and the last page.
  return [
    1,
    '...',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    '...',
    totalPages
  ]
}

export const capitalizeFirstLetter = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
