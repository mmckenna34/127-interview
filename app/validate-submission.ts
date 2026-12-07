import {
  addressFieldNames,
  draftSectionFieldNames,
  notesLimit,
  personalInformationFieldNames,
  requiredFields,
  states,
} from './submission-fields'
import type {
  DraftFieldName,
  DraftSection,
  FieldErrors,
  FieldName,
  IntakeDraft,
  RequiredFieldName,
} from './submission-fields'

type SubmissionValues = Record<FieldName, string>
type ValidationResult =
  | { valid: true; values: SubmissionValues }
  | { valid: false; error: { message: string } | { fieldErrors: FieldErrors } }

const draftFieldNames = [...personalInformationFieldNames, ...addressFieldNames]

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function validateEmail(value: string): string | undefined {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Enter an email address such as name@example.com.'
  }
}

function validatePhone(value: string): string | undefined {
  const northAmericanPhone =
    /^(?:\([2-9]\d{2}\)|[2-9]\d{2})[ .-]?[2-9]\d{2}[ .-]?\d{4}$/

  if (!northAmericanPhone.test(value)) {
    return 'Enter a valid 10-digit phone number.'
  }
}

function validateState(value: string): string | undefined {
  if (!states.includes(value)) return 'Select a U.S. state or D.C.'
}

function validatePostalCode(value: string): string | undefined {
  if (!/^\d{5}(?:\d{4})?$/.test(value))
    return 'Enter a ZIP code with 5 or 9 digits.'
}

function validateNotes(value: unknown): string | undefined {
  if (value === undefined) return
  if (typeof value !== 'string') return 'Enter notes as text.'
  if (value.trim().length > notesLimit) {
    return `Enter ${notesLimit.toLocaleString('en-US')} characters or fewer.`
  }
}

const fieldValidators: Partial<
  Record<RequiredFieldName, (value: string) => string | undefined>
> = {
  email: validateEmail,
  phone: validatePhone,
  state: validateState,
  postalCode: validatePostalCode,
}

function validateRequiredField(
  name: RequiredFieldName,
  value: string,
): string | undefined {
  if (!value) return requiredFields[name]
  return fieldValidators[name]?.(value)
}

function normalizeDraftValues(
  names: readonly DraftFieldName[],
  input: Record<string, unknown>,
) {
  return names.map((name) => [name, normalizeText(input[name])] as const)
}

function getDraftFieldErrors(
  names: readonly DraftFieldName[],
  input: Record<string, unknown>,
): FieldErrors {
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = input[name]
      const error =
        name === 'addressLine2'
          ? validateOptionalUnit(value)
          : validateRequiredField(name, normalizeText(value))
      return error ? [[name, error] as const] : []
    }),
  )
}

function validateOptionalUnit(value: unknown): string | undefined {
  if (value !== undefined && typeof value !== 'string')
    return 'Enter the apartment, suite, or unit as text.'
}

export function validatePersonalInformation(
  input: Record<string, unknown>,
): FieldErrors {
  return getDraftFieldErrors(personalInformationFieldNames, input)
}

export function validateAddress(input: Record<string, unknown>): FieldErrors {
  return getDraftFieldErrors(addressFieldNames, input)
}

export function validateDraftSection(
  section: DraftSection,
  input: Record<string, unknown>,
) {
  const names = draftSectionFieldNames[section]
  const values: IntakeDraft = Object.fromEntries(
    normalizeDraftValues(names, input),
  )
  return { values, fieldErrors: getDraftFieldErrors(names, input) }
}

export function validateAdditionalInformation(
  input: Record<string, unknown>,
): FieldErrors {
  const error = validateNotes(input.notes)
  return error ? { notes: error } : {}
}

export function validateSubmission(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return {
      valid: false,
      error: { message: 'Enter your information and try again.' },
    }
  }

  const body = input as Record<string, unknown>
  const fieldErrors: FieldErrors = {
    ...getDraftFieldErrors(draftFieldNames, body),
    ...validateAdditionalInformation(body),
  }

  if (Object.keys(fieldErrors).length) {
    return { valid: false, error: { fieldErrors } }
  }

  const values = Object.fromEntries(
    normalizeDraftValues(draftFieldNames, body),
  ) as Record<DraftFieldName, string>
  return {
    valid: true,
    values: { ...values, notes: normalizeText(body.notes) },
  }
}
