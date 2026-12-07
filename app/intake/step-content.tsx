'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useIntakeDraft } from './intake-draft'

export function StepContent({
  children,
  finalStep = false,
}: {
  children: ReactNode
  finalStep?: boolean
}) {
  const router = useRouter()
  const { restoreStatus, retryRestore, isSubmitting, confirmationId } =
    useIntakeDraft()

  useEffect(() => {
    if (!finalStep && confirmationId)
      router.replace('/intake/additional-information')
  }, [confirmationId, finalStep, router])

  if (restoreStatus === 'loading')
    return <p role="status">Loading intake form…</p>

  if (restoreStatus === 'failed') {
    return (
      <>
        <p className="feedback error" role="alert">
          Your saved draft could not be loaded.
        </p>
        <button type="button" onClick={retryRestore}>
          Retry
        </button>
      </>
    )
  }

  if (!finalStep && isSubmitting) return <p role="status">Saving submission…</p>
  if (!finalStep && confirmationId)
    return <p role="status">Opening submission confirmation…</p>

  return children
}
