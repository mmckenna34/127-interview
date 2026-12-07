'use client'

import { useEffect, useRef } from 'react'
import { useIntakeDraft } from './intake-draft'

export function useStepErrors() {
  const { errors, setErrors } = useIntakeDraft()
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (Object.keys(errors).length) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [errors])

  return { errors, setErrors, form }
}
