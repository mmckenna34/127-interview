export const states = (
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS ' +
  'MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'
).split(' ')

export const requiredFields = {
  fullName: 'Enter your full name.',
  email: 'Enter your email address.',
  phone: 'Enter your phone number.',
  addressLine1: 'Enter your street address.',
  city: 'Enter your city.',
  state: 'Select your state.',
  postalCode: 'Enter your ZIP code.',
}

export const notesLimit = 2000

export type RequiredFieldName = keyof typeof requiredFields
export type DraftFieldName = RequiredFieldName | 'addressLine2'
export type FieldName = DraftFieldName | 'notes'
export type FieldErrors = Partial<Record<FieldName, string>>

export const personalInformationFieldNames = [
  'fullName',
  'email',
  'phone',
] as const satisfies readonly RequiredFieldName[]
export const addressFieldNames = [
  'addressLine1',
  'addressLine2',
  'city',
  'state',
  'postalCode',
] as const satisfies readonly DraftFieldName[]

export const draftSectionFieldNames = {
  personalInformation: personalInformationFieldNames,
  address: addressFieldNames,
}

export type DraftSection = keyof typeof draftSectionFieldNames
export type IntakeDraft = Partial<Record<FieldName, string>>
