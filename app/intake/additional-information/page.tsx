'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { NotesInput } from '../../components/intake-inputs'
import { addressFieldNames, personalInformationFieldNames } from '../../submission-fields'
import type { FieldErrors } from '../../submission-fields'
import { validateAdditionalInformation, validateAddress, validatePersonalInformation } from '../../validate-submission'
import { readDraftFields, useIntakeDraft } from '../intake-draft'
import { useStepErrors } from '../use-step-errors'

const saveError = 'Your submission could not be saved. Try again.'

function getInvalidStep(errors: FieldErrors) {
  if (personalInformationFieldNames.some((name) => errors[name])) return '/intake/personal-information'
  if (addressFieldNames.some((name) => errors[name])) return '/intake/address'
  return undefined
}

export default function AdditionalInformationPage() {
  const router = useRouter()
  const { draft, draftId, updateDraft, isSectionSaved, completeDraft, confirmationId } = useIntakeDraft()
  const { errors, setErrors, form } = useStepErrors()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  const needsPersonalInformation = !isSectionSaved('personalInformation') || Object.keys(validatePersonalInformation(draft)).length > 0
  const needsAddress = !isSectionSaved('address') || Object.keys(validateAddress(draft)).length > 0

  useEffect(() => {
    if (confirmationId) return
    if (needsPersonalInformation) router.replace('/intake/personal-information')
    else if (needsAddress) router.replace('/intake/address')
  }, [confirmationId, needsPersonalInformation, needsAddress, router])

  if (!confirmationId && (!draftId || needsPersonalInformation || needsAddress)) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current || !draftId) return

    setMessage('')
    const notes = readDraftFields(event.currentTarget, ['notes'])
    updateDraft(notes)

    const fieldErrors = validateAdditionalInformation(notes)
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length) return

    saving.current = true
    setPending(true)

    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftId, ...notes }),
      })
      const result = await response.json()

      if (response.ok) {
        completeDraft(result.id)
      } else if (result.fieldErrors) {
        setErrors(result.fieldErrors)
        const step = getInvalidStep(result.fieldErrors)
        if (step) router.push(step)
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

  return (
    <main>
      <h1>Additional information</h1>
      <p className="intro">Step 3 of 3</p>
      {confirmationId ? (
        <>
          <p className="feedback success" role="status">
            <strong>Submission saved.</strong><br />
            Submission ID <code>{confirmationId}</code>
          </p>
          <Link href="/intake/personal-information">Start a new submission</Link>
        </>
      ) : (
        <form
          ref={form}
          onChange={(event) => updateDraft(readDraftFields(event.currentTarget, ['notes']))}
          onSubmit={submit}
          noValidate
        >
          <fieldset disabled={pending} aria-label="Additional information">
            <NotesInput error={errors.notes} defaultValue={draft.notes} />
          </fieldset>
          {message && <p className="feedback error" role="alert">{message}</p>}
          <div className="step-actions">
            <Link href="/intake/address" onNavigate={(event) => { if (pending) event.preventDefault() }} aria-disabled={pending}>Back</Link>
            <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Submit'}</button>
          </div>
        </form>
      )}
    </main>
  )
}
