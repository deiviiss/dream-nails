'use client';
import { useFormStatus } from 'react-dom'
import { CgSpinnerTwo } from 'react-icons/cg'
import { Button } from '@/components/ui/button'

import type { JSX } from "react";

interface Props {
  name?: string
  className: string
  variant?: 'outline' | 'secondary' | 'link' | 'destructive'
  icon?: JSX.Element
  isSubmitting?: boolean
}

export const ButtonSaved = ({ name, className, icon, variant, isSubmitting = false }: Props) => {
  const { pending } = useFormStatus()
  const submitting = isSubmitting || pending

  return (
    <Button
      variant={variant || 'default'}
      disabled={submitting}
      className={className}
      type='submit'
    >
      <span className={`flex gap-1 items-center transition-opacity duration-300 ${submitting ? 'opacity-0' : 'opacity-100'}`}>
        {icon}
        {name}
      </span>
      <span className={`flex gap-1 items-center transition-opacity duration-300 ${submitting ? 'opacity-100' : 'opacity-0'} absolute`}>
        <CgSpinnerTwo className='animate-spin h-5 w-5' />
        Guardando
      </span>
    </Button>
  )
}
