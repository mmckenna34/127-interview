'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { AddressFields } from '../../components/address-fields'
import { validatePersonalInformation } from '../../validate-submission'
import { useIntakeDraft } from '../intake-draft'
import { useSaveDraftSection } from '../use-save-draft-section'

export default function AddressPage() {
  const router = useRouter()
  const { draft, isSectionSaved } = useIntakeDraft()
  const { errors, form, message, onSubmit, pending, readSection } = useSaveDraftSection('address', '/intake/additional-information')
  const canEnter = isSectionSaved('personalInformation') && !Object.keys(validatePersonalInformation(draft)).length

  useEffect(() => {
    if (!canEnter) router.replace('/intake/personal-information')
  }, [canEnter, router])

  if (!canEnter) return null

  return (
    <main>
      <h1>Mailing address</h1>
      <p className="intro">Step 2 of 3</p>
      <form ref={form} onChange={(event) => readSection(event.currentTarget)} onSubmit={onSubmit} noValidate>
        <fieldset disabled={pending} aria-label="Mailing address">
          <AddressFields errors={errors} defaultValues={draft} />
        </fieldset>
        {message && <p className="feedback error" role="alert">{message}</p>}
        <div className="step-actions">
          <Link href="/intake/personal-information" onNavigate={(event) => { if (pending) event.preventDefault() }} aria-disabled={pending}>Back</Link>
          <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Continue'}</button>
        </div>
      </form>
    </main>
  )
}
