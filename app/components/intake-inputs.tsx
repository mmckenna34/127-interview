import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react'
import { formatPhone } from '../format-phone'
import { notesLimit, states } from '../submission-fields'
import type { DraftFieldName, FieldName } from '../submission-fields'

type FieldProps = {
  name: FieldName
  label: string
  error?: string
  hint?: string
}

type TextInputProps = Omit<FieldProps, 'name'> &
  Pick<
    InputHTMLAttributes<HTMLInputElement>,
    | 'autoComplete'
    | 'defaultValue'
    | 'inputMode'
    | 'onChange'
    | 'required'
    | 'type'
  > & {
    name: Exclude<DraftFieldName, 'state'>
  }

function Field({
  name,
  label,
  error,
  hint,
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {hint && <small id={`${name}-hint`}>{hint}</small>}
      {children}
      {error && (
        <p className="error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

function inputAttributes(name: FieldName, error?: string, hint?: string) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`]
    .filter(Boolean)
    .join(' ')

  return {
    id: name,
    name,
    'aria-invalid': !!error,
    'aria-describedby': describedBy || undefined,
  }
}

export function TextInput({
  name,
  label,
  error,
  hint,
  required = true,
  ...props
}: TextInputProps) {
  return (
    <Field name={name} label={label} error={error} hint={hint}>
      <input
        {...props}
        {...inputAttributes(name, error, hint)}
        required={required}
      />
    </Field>
  )
}

function formatPhoneInput(event: ChangeEvent<HTMLInputElement>) {
  const input = event.currentTarget
  const { value } = input
  const formatted = formatPhone(value)
  if (formatted === value) return

  const selection = input.selectionStart ?? value.length
  const digitsBeforeSelection = value
    .slice(0, selection)
    .replace(/\D/g, '').length
  const digits = [...formatted.matchAll(/\d/g)]
  const afterDigit = (digits[digitsBeforeSelection - 1]?.index ?? -1) + 1
  const caret = selection === value.length ? formatted.length : afterDigit
  const deleteForward =
    (event.nativeEvent as InputEvent).inputType === 'deleteContentForward'
  const nextIsSeparator = formatted[caret] === '-' || formatted[caret] === ' '
  const nextCaret = deleteForward && nextIsSeparator ? caret + 1 : caret

  input.value = formatted
  input.setSelectionRange(nextCaret, nextCaret)
}

export function PhoneInput({
  error,
  defaultValue,
}: {
  error?: string
  defaultValue?: string
}) {
  return (
    <TextInput
      name="phone"
      label="Phone"
      type="tel"
      autoComplete="tel"
      hint="Use 10 digits, for example 617-555-0100."
      defaultValue={defaultValue}
      onChange={formatPhoneInput}
      error={error}
    />
  )
}

function keepZipDigits(event: ChangeEvent<HTMLInputElement>) {
  const input = event.currentTarget
  const digits = input.value.replace(/\D/g, '')
  if (digits === input.value) return

  const caret = input.value
    .slice(0, input.selectionStart ?? input.value.length)
    .replace(/\D/g, '').length
  input.value = digits
  input.setSelectionRange(caret, caret)
}

export function ZipCodeInput({
  error,
  defaultValue,
}: {
  error?: string
  defaultValue?: string
}) {
  return (
    <TextInput
      name="postalCode"
      label="ZIP code"
      hint="Enter 5 or 9 digits."
      autoComplete="postal-code"
      inputMode="numeric"
      defaultValue={defaultValue}
      onChange={keepZipDigits}
      error={error}
    />
  )
}

export function StateSelect({
  error,
  defaultValue = '',
}: {
  error?: string
  defaultValue?: string
}) {
  return (
    <Field name="state" label="State" error={error}>
      <select
        {...inputAttributes('state', error)}
        defaultValue={defaultValue}
        autoComplete="address-level1"
        required
      >
        <option value="" disabled>
          Select a state
        </option>
        {states.map((state) => (
          <option key={state} value={state}>
            {state}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function NotesInput({
  error,
  defaultValue,
}: {
  error?: string
  defaultValue?: string
}) {
  return (
    <Field name="notes" label="Notes (optional)" error={error}>
      <textarea
        {...inputAttributes('notes', error)}
        defaultValue={defaultValue}
        rows={4}
        maxLength={notesLimit}
      />
    </Field>
  )
}
