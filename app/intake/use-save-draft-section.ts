'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { draftSectionFieldNames } from '../submission-fields'
import type { DraftSection } from '../submission-fields'
import { validateDraftSection } from '../validate-submission'
import { readDraftFields, useIntakeDraft } from './intake-draft'
import { useStepErrors } from './use-step-errors'

const saveError = 'This section could not be saved. Try again.'

export function useSaveDraftSection(section: DraftSection, nextPage: string) {
  const router = useRouter()
  const { ensureDraftId, updateDraft, markSectionSaved } = useIntakeDraft()
  const { errors, setErrors, form } = useStepErrors()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const saving = useRef(false)

  function readSection(form: HTMLFormElement) {
    const values = readDraftFields(form, draftSectionFieldNames[section])
    updateDraft(values)
    return values
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return

    setMessage('')
    const values = readSection(event.currentTarget)
    const validation = validateDraftSection(section, values)
    const { fieldErrors } = validation
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length) return

    saving.current = true
    setPending(true)

    try {
      const id = ensureDraftId()
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, section, values }),
      })
      const result = await response.json()

      if (response.ok) {
        markSectionSaved(validation.values)
        router.push(nextPage)
      } else if (result.fieldErrors) {
        setErrors(result.fieldErrors)
      } else {
        setMessage(result.message ?? saveError)
      }
    } catch {
      setMessage(saveError)
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  return { form, errors, message, pending, onSubmit, readSection }
}
