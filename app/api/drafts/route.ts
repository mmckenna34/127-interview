import { isDraftId } from '../../intake-api'
import {
  hasSubmission,
  readDraft,
  removeDraft,
  saveDraftSection,
} from '../../intake-storage'
import { validateDraftSection } from '../../validate-submission'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!isDraftId(id))
    return Response.json({ message: 'Invalid draft ID.' }, { status: 400 })

  try {
    if (await hasSubmission(id)) return Response.json({ submissionId: id })
    const values = await readDraft(id)
    if (!values) {
      if (await hasSubmission(id)) return Response.json({ submissionId: id })
      return Response.json({ message: 'Draft not found.' }, { status: 404 })
    }
    return Response.json(
      { values },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json(
      { message: 'Your saved draft could not be loaded.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return Response.json({ message: 'Invalid draft data.' }, { status: 400 })
  }

  const { id, section, values } = input as Record<string, unknown>
  if (
    !isDraftId(id) ||
    (section !== 'personalInformation' && section !== 'address')
  ) {
    return Response.json({ message: 'Invalid draft section.' }, { status: 400 })
  }

  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    return Response.json({ message: 'Invalid draft data.' }, { status: 400 })
  }

  const validation = validateDraftSection(
    section,
    values as Record<string, unknown>,
  )
  if (Object.keys(validation.fieldErrors).length) {
    return Response.json(
      { fieldErrors: validation.fieldErrors },
      { status: 400 },
    )
  }

  try {
    if (await hasSubmission(id)) {
      return Response.json(
        { message: 'This draft has already been submitted.' },
        { status: 409 },
      )
    }

    if (section === 'address' && !(await readDraft(id))) {
      return Response.json(
        { message: 'Save your personal information before continuing.' },
        { status: 409 },
      )
    }

    await saveDraftSection(id, section, validation.values)
    if (await hasSubmission(id)) {
      await removeDraft(id).catch(() => undefined)
      return Response.json(
        { message: 'This draft has already been submitted.' },
        { status: 409 },
      )
    }
    return Response.json({ id })
  } catch {
    return Response.json(
      { message: 'This section could not be saved. Try again.' },
      { status: 500 },
    )
  }
}
