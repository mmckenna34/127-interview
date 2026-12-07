'use client'

import { PersonalInformationFields } from '../../components/personal-information-fields'
import { useIntakeDraft } from '../intake-draft'
import { useSaveDraftSection } from '../use-save-draft-section'

export function PersonalInformationForm() {
  const { draft } = useIntakeDraft()
  const { errors, form, message, onSubmit, pending, readSection } =
    useSaveDraftSection('personalInformation', '/intake/address')

  return (
    <form
      ref={form}
      onChange={(event) => readSection(event.currentTarget)}
      onSubmit={onSubmit}
      noValidate
    >
      <fieldset disabled={pending} aria-label="Personal information">
        <PersonalInformationFields errors={errors} defaultValues={draft} />
      </fieldset>
      {message && (
        <p className="feedback error" role="alert">
          {message}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? 'Saving…' : 'Continue'}
      </button>
    </form>
  )
}
