'use client';
import { useRouter } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'

import type { JSX } from "react";

interface Props {
  name?: string
  className: string
  variant?: 'outline' | 'secondary' | 'link' | 'destructive'
  icon?: JSX.Element
  isSubmitting?: boolean
}

export const ButtonBack = ({ name, className, icon, variant, isSubmitting = false }: Props) => {
  const router = useRouter()
  const { pending } = useFormStatus()
  const submitting = isSubmitting || pending

  return (
    <Button
      variant={variant || 'default'}
      disabled={submitting}
      onClick={() => { router.back() }}
      className={className}
      type='button'
    >
      {icon}
      {name}
    </Button>
  )
}
