import {
  addressFieldNames,
  personalInformationFieldNames,
} from './submission-fields'
import type { FieldErrors } from './submission-fields'

type SubmissionError = { fieldErrors: FieldErrors } | { message: string }
export type SubmissionResponse = { id: string } | SubmissionError

const knownFields = new Set<string>([
  ...personalInformationFieldNames,
  ...addressFieldNames,
  'notes',
])

export function isDraftId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      value,
    )
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSubmissionReceipt(
  value: unknown,
  draftId: string,
): value is { id: string } {
  return isRecord(value) && isDraftId(value.id) && value.id === draftId
}

export function readSubmissionError(
  value: unknown,
): SubmissionError | undefined {
  if (!isRecord(value)) return

  if (isRecord(value.fieldErrors)) {
    const entries = Object.entries(value.fieldErrors)
    if (
      entries.length &&
      entries.every(
        ([field, message]) =>
          knownFields.has(field) &&
          typeof message === 'string' &&
          message.trim(),
      )
    ) {
      return { fieldErrors: Object.fromEntries(entries) }
    }
  }

  if (typeof value.message === 'string' && value.message.trim())
    return { message: value.message }
}
