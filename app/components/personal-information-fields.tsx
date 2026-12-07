import type { FieldErrors } from '../submission-fields'
import { PhoneInput, TextInput } from './intake-inputs'

type Props = {
  errors: FieldErrors
  defaultValues?: Partial<Record<'fullName' | 'email' | 'phone', string>>
}

export function PersonalInformationFields({ errors, defaultValues }: Props) {
  return (
    <>
      <TextInput
        name="fullName"
        label="Full name"
        autoComplete="name"
        defaultValue={defaultValues?.fullName}
        error={errors.fullName}
      />
      <div className="field-row">
        <TextInput
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          defaultValue={defaultValues?.email}
          error={errors.email}
        />
        <PhoneInput defaultValue={defaultValues?.phone} error={errors.phone} />
      </div>
    </>
  )
}
