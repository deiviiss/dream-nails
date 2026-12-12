import { clsx } from 'clsx'
import Link from 'next/link'
import { type JSX } from 'react'

import { arapey } from '@/config/fonts'

interface Breadcrumb {
  label: string
  href: string
  active?: boolean
}

export default function Breadcrumbs({
  breadcrumbs,
  className = 'mb-4'
}: {
  breadcrumbs: Breadcrumb[]
  className?: string
}): JSX.Element {
  return (
    <nav aria-label='Breadcrumb' className={clsx('block', className)}>
      <ol className={clsx(arapey.className, 'flex text-xl md:text-2xl')}>
        {breadcrumbs.map((breadcrumb, index) => (
          <li
            key={breadcrumb.href}
            aria-current={breadcrumb.active}
            className={clsx(
              breadcrumb.active ?? false ? 'text-white' : 'text-gray-400'
            )}
          >
            <Link href={breadcrumb.href}>{breadcrumb.label}</Link>
            {index < breadcrumbs.length - 1
              ? (<span className='mx-3 inline-block'>/</span>)
              : null}
          </li>
        ))}
      </ol>
    </nav>
  )
}
