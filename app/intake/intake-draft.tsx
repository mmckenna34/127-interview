'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { isSubmissionReceipt, readSubmissionError } from '../intake-api'
import { draftSectionFieldNames } from '../submission-fields'
import type {
  DraftSection,
  FieldErrors,
  FieldName,
  IntakeDraft,
} from '../submission-fields'

type IntakeDraftContext = {
  draft: IntakeDraft
  ensureDraftId: () => string
  updateDraft: (values: IntakeDraft) => void
  markSectionSaved: (values: IntakeDraft) => void
  isSectionSaved: (section: DraftSection) => boolean
  errors: FieldErrors
  setErrors: (errors: FieldErrors) => void
  restoreStatus: 'loading' | 'ready' | 'failed'
  retryRestore: () => void
  isSubmitting: boolean
  submissionMessage: string
  submitDraft: (notes: string) => Promise<FieldErrors | undefined>
  confirmationId: string | null
  startNewSubmission: () => void
}

const DraftContext = createContext<IntakeDraftContext | null>(null)
const draftStorageKey = 'intakeDraftId'
const submissionError = 'Your submission could not be saved. Try again.'

export function readDraftFields(
  form: HTMLFormElement,
  names: readonly FieldName[],
): IntakeDraft {
  const data = new FormData(form)
  return Object.fromEntries(
    names.map((name) => [name, String(data.get(name) ?? '')]),
  )
}

export function IntakeDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<IntakeDraft>({})
  const [savedDraft, setSavedDraft] = useState<IntakeDraft>({})
  const [draftId, setDraftId] = useState<string | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [confirmationId, setConfirmationId] = useState<string | null>(null)
  const [restoreStatus, setRestoreStatus] =
    useState<IntakeDraftContext['restoreStatus']>('loading')
  const [restoreAttempt, setRestoreAttempt] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionMessage, setSubmissionMessage] = useState('')
  const submitting = useRef(false)

  useEffect(() => {
    const controller = new AbortController()

    async function restoreDraft() {
      let status: IntakeDraftContext['restoreStatus'] = 'ready'

      try {
        const id = sessionStorage.getItem(draftStorageKey)
        if (!id) return

        const response = await fetch(
          `/api/drafts?id=${encodeURIComponent(id)}`,
          { signal: controller.signal },
        )
        if (response.status === 404 || response.status === 400) {
          sessionStorage.removeItem(draftStorageKey)
          return
        }
        if (!response.ok) throw new Error('Draft load failed.')

        const result = await response.json()
        if (controller.signal.aborted) return
        if (result.submissionId) {
          setConfirmationId(result.submissionId)
          sessionStorage.removeItem(draftStorageKey)
        } else {
          setDraft(result.values)
          setSavedDraft(result.values)
          setDraftId(id)
        }
      } catch {
        status = 'failed'
      } finally {
        if (!controller.signal.aborted) setRestoreStatus(status)
      }
    }

    void restoreDraft()
    return () => controller.abort()
  }, [restoreAttempt])

  function retryRestore() {
    setRestoreStatus('loading')
    setRestoreAttempt((attempt) => attempt + 1)
  }

  function ensureDraftId() {
    if (draftId) return draftId

    const id = crypto.randomUUID()
    sessionStorage.setItem(draftStorageKey, id)
    setDraftId(id)
    setConfirmationId(null)
    return id
  }

  function updateDraft(values: IntakeDraft) {
    if (submitting.current) return
    setDraft((current) => ({ ...current, ...values }))
  }

  function markSectionSaved(values: IntakeDraft) {
    setSavedDraft((current) => ({ ...current, ...values }))
  }

  function isSectionSaved(section: DraftSection) {
    return draftSectionFieldNames[section].every(
      (name) =>
        savedDraft[name] !== undefined &&
        savedDraft[name] === draft[name]?.trim(),
    )
  }

  function completeDraft(id: string) {
    setConfirmationId(id)
    setDraft({})
    setSavedDraft({})
    setDraftId(null)
    setErrors({})
    sessionStorage.removeItem(draftStorageKey)
  }

  function startNewSubmission() {
    setConfirmationId(null)
    setSubmissionMessage('')
  }

  async function submitDraft(notes: string): Promise<FieldErrors | undefined> {
    if (!draftId || submitting.current) return

    submitting.current = true
    setIsSubmitting(true)
    setSubmissionMessage('')

    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftId, notes }),
      })
      const payload: unknown = await response.json()

      if (response.ok && isSubmissionReceipt(payload, draftId)) {
        completeDraft(payload.id)
        return
      }

      const error = response.ok ? undefined : readSubmissionError(payload)
      if (error && 'fieldErrors' in error) {
        setErrors(error.fieldErrors)
        return error.fieldErrors
      }

      setSubmissionMessage(error?.message ?? submissionError)
    } catch {
      setSubmissionMessage(submissionError)
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <DraftContext.Provider
      value={{
        draft,
        ensureDraftId,
        updateDraft,
        markSectionSaved,
        isSectionSaved,
        errors,
        setErrors,
        restoreStatus,
        retryRestore,
        isSubmitting,
        submissionMessage,
        submitDraft,
        confirmationId,
        startNewSubmission,
      }}
    >
      {children}
    </DraftContext.Provider>
  )
}

export function useIntakeDraft() {
  const context = useContext(DraftContext)
  if (!context) throw new Error('Intake draft requires an IntakeDraftProvider.')
  return context
}
