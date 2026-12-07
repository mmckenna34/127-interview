import { randomUUID } from 'node:crypto'
import { hasSubmission, isDraftId, readDraft, removeDraft, saveSubmission } from '../../intake-storage'
import { validateSubmission } from '../../validate-submission'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => undefined)
  const { draftId, notes } = (input ?? {}) as Record<string, unknown>

  if (draftId !== undefined && !isDraftId(draftId)) {
    return Response.json({ message: 'Invalid draft ID.' }, { status: 400 })
  }

  try {
    if (draftId && await hasSubmission(draftId)) return Response.json({ id: draftId })

    const draft = draftId ? await readDraft(draftId) : null
    const validation = validateSubmission(draftId ? { ...draft, notes } : input)
    if (!validation.valid) {
      if (draftId && await hasSubmission(draftId)) return Response.json({ id: draftId })
      return Response.json(validation.error, { status: 400 })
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
    return Response.json({ id }, { status: 201 })
  } catch {
    return Response.json({ message: 'Your submission could not be saved. Try again.' }, { status: 500 })
  }
}
