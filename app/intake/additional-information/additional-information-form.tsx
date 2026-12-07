'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { FormEvent } from 'react'
import { NotesInput } from '../../components/intake-inputs'
import {
  addressFieldNames,
  personalInformationFieldNames,
} from '../../submission-fields'
import type { FieldErrors } from '../../submission-fields'
import {
  validateAdditionalInformation,
  validateAddress,
  validatePersonalInformation,
} from '../../validate-submission'
import { readDraftFields, useIntakeDraft } from '../intake-draft'
import { useStepErrors } from '../use-step-errors'

function getInvalidStep(errors: FieldErrors) {
  if (personalInformationFieldNames.some((name) => errors[name]))
    return '/intake/personal-information'
  if (addressFieldNames.some((name) => errors[name])) return '/intake/address'
  return undefined
}

export function AdditionalInformationForm() {
  const router = useRouter()
  const {
    draft,
    updateDraft,
    isSectionSaved,
    submitDraft,
    isSubmitting,
    submissionMessage,
    confirmationId,
    startNewSubmission,
  } = useIntakeDraft()
  const { errors, setErrors, form } = useStepErrors()
  const needsPersonalInformation =
    !isSectionSaved('personalInformation') ||
    Object.keys(validatePersonalInformation(draft)).length > 0
  const needsAddress =
    !isSectionSaved('address') || Object.keys(validateAddress(draft)).length > 0

  useEffect(() => {
    if (confirmationId) return
    if (needsPersonalInformation) router.replace('/intake/personal-information')
    else if (needsAddress) router.replace('/intake/address')
  }, [confirmationId, needsPersonalInformation, needsAddress, router])

  if (!confirmationId && (needsPersonalInformation || needsAddress)) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const notes = readDraftFields(event.currentTarget, ['notes'])
    updateDraft(notes)

    const fieldErrors = validateAdditionalInformation(notes)
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length) return

    const serverErrors = await submitDraft(notes.notes ?? '')
    const step = serverErrors && getInvalidStep(serverErrors)
    if (step) router.push(step)
  }

  if (confirmationId)
    return (
      <>
        <p className="feedback success" role="status">
          <strong>Submission saved.</strong>
          <br />
          Submission ID <code>{confirmationId}</code>
        </p>
        <Link
          href="/intake/personal-information"
          onNavigate={startNewSubmission}
        >
          Start a new submission
        </Link>
      </>
    )

  return (
    <form
      ref={form}
      onChange={(event) =>
        updateDraft(readDraftFields(event.currentTarget, ['notes']))
      }
      onSubmit={submit}
      noValidate
    >
      <fieldset disabled={isSubmitting} aria-label="Additional information">
        <NotesInput error={errors.notes} defaultValue={draft.notes} />
      </fieldset>
      {submissionMessage && (
        <p className="feedback error" role="alert">
          {submissionMessage}
        </p>
      )}
      <div className="step-actions">
        <Link
          href="/intake/address"
          onNavigate={(event) => {
            if (isSubmitting) event.preventDefault()
          }}
          aria-disabled={isSubmitting}
        >
          Back
        </Link>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </form>
  )
}
