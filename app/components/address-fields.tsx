import type { addressFieldNames, FieldErrors } from '../submission-fields'
import { StateSelect, TextInput, ZipCodeInput } from './intake-inputs'

type Props = {
  errors: FieldErrors
  defaultValues?: Partial<Record<(typeof addressFieldNames)[number], string>>
}

export function AddressFields({ errors, defaultValues }: Props) {
  return (
    <>
      <TextInput
        name="addressLine1"
        label="Street address"
        autoComplete="address-line1"
        defaultValue={defaultValues?.addressLine1}
        error={errors.addressLine1}
      />
      <TextInput
        name="addressLine2"
        label="Apartment, suite, or unit (optional)"
        autoComplete="address-line2"
        defaultValue={defaultValues?.addressLine2}
        error={errors.addressLine2}
        required={false}
      />
      <TextInput
        name="city"
        label="City"
        autoComplete="address-level2"
        defaultValue={defaultValues?.city}
        error={errors.city}
      />
      <div className="field-row">
        <StateSelect error={errors.state} defaultValue={defaultValues?.state} />
        <ZipCodeInput
          defaultValue={defaultValues?.postalCode}
          error={errors.postalCode}
        />
      </div>
    </>
  )
}
