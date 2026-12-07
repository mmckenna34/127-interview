import { randomUUID } from 'node:crypto'
import { isDraftId } from '../../intake-api'
import type { SubmissionResponse } from '../../intake-api'
import {
  hasSubmission,
  readDraft,
  removeDraft,
  saveSubmission,
} from '../../intake-storage'
import { validateSubmission } from '../../validate-submission'

export const runtime = 'nodejs'

function reply(body: SubmissionResponse, status = 200) {
  return Response.json(body, { status })
}

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => undefined)
  const { draftId, notes } = (input ?? {}) as Record<string, unknown>

  if (draftId !== undefined && !isDraftId(draftId)) {
    return reply({ message: 'Invalid draft ID.' }, 400)
  }

  try {
    if (draftId && (await hasSubmission(draftId))) return reply({ id: draftId })

    const draft = draftId ? await readDraft(draftId) : null
    const validation = validateSubmission(draftId ? { ...draft, notes } : input)
    if (!validation.valid) {
      if (draftId && (await hasSubmission(draftId)))
        return reply({ id: draftId })
      return reply(validation.error, 400)
    }

    const id = draftId ?? randomUUID()
    const { values } = validation
    const record = {
      id,
      submittedAt: new Date().toISOString(),
      personalInformation: {
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
      },
      address: {
        line1: values.addressLine1,
        line2: values.addressLine2,
        city: values.city,
        state: values.state,
        postalCode: values.postalCode,
        country: 'US',
      },
      additionalInformation: values.notes ? { notes: values.notes } : {},
    }

    await saveSubmission(id, record)
    if (draftId) await removeDraft(draftId).catch(() => undefined)
    return reply({ id }, 201)
  } catch {
    return reply(
      { message: 'Your submission could not be saved. Try again.' },
      500,
    )
  }
}
