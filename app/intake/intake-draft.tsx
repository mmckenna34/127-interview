'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { draftSectionFieldNames } from '../submission-fields'
import type { DraftSection, FieldErrors, FieldName, IntakeDraft } from '../submission-fields'

type IntakeDraftContext = {
  draft: IntakeDraft
  draftId: string | null
  ensureDraftId: () => string
  updateDraft: (values: IntakeDraft) => void
  markSectionSaved: (values: IntakeDraft) => void
  isSectionSaved: (section: DraftSection) => boolean
  errors: FieldErrors
  setErrors: (errors: FieldErrors) => void
  confirmationId: string | null
  completeDraft: (id: string) => void
}

const DraftContext = createContext<IntakeDraftContext | null>(null)
const draftStorageKey = 'intakeDraftId'

export function readDraftFields(form: HTMLFormElement, names: readonly FieldName[]): IntakeDraft {
  const data = new FormData(form)
  return Object.fromEntries(names.map((name) => [name, String(data.get(name) ?? '')]))
}

export function IntakeDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<IntakeDraft>({})
  const [savedDraft, setSavedDraft] = useState<IntakeDraft>({})
  const [draftId, setDraftId] = useState<string | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [confirmationId, setConfirmationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [restoreFailed, setRestoreFailed] = useState(false)
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function restoreDraft() {
      try {
        const id = sessionStorage.getItem(draftStorageKey)
        if (!id) return

        const response = await fetch(`/api/drafts?id=${encodeURIComponent(id)}`, { signal: controller.signal })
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
        if (!controller.signal.aborted) setRestoreFailed(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void restoreDraft()
    return () => controller.abort()
  }, [restoreAttempt])

  function ensureDraftId() {
    if (draftId) return draftId

    const id = crypto.randomUUID()
    sessionStorage.setItem(draftStorageKey, id)
    setDraftId(id)
    setConfirmationId(null)
    return id
  }

  function updateDraft(values: IntakeDraft) {
    setDraft((current) => ({ ...current, ...values }))
  }

  function markSectionSaved(values: IntakeDraft) {
    setSavedDraft((current) => ({ ...current, ...values }))
  }

  function isSectionSaved(section: DraftSection) {
    return draftSectionFieldNames[section].every((name) => (
      savedDraft[name] !== undefined && savedDraft[name] === draft[name]?.trim()
    ))
  }

  function completeDraft(id: string) {
    setConfirmationId(id)
    setDraft({})
    setSavedDraft({})
    setDraftId(null)
    setErrors({})
    sessionStorage.removeItem(draftStorageKey)
  }

  if (loading) return <main><p role="status">Loading intake form…</p></main>

  if (restoreFailed) {
    return (
      <main>
        <p className="feedback error" role="alert">Your saved draft could not be loaded.</p>
        <button type="button" onClick={() => {
          setRestoreFailed(false)
          setLoading(true)
          setRestoreAttempt((attempt) => attempt + 1)
        }}>Retry</button>
      </main>
    )
  }

  return (
    <DraftContext.Provider value={{
      draft, draftId, ensureDraftId, updateDraft, markSectionSaved, isSectionSaved,
      errors, setErrors, confirmationId, completeDraft,
    }}>
      {children}
    </DraftContext.Provider>
  )
}

export function useIntakeDraft() {
  const context = useContext(DraftContext)
  if (!context) throw new Error('Intake draft requires an IntakeDraftProvider.')
  return context
}
