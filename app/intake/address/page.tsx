import { StepContent } from '../step-content'
import { AddressForm } from './address-form'

export default function AddressPage() {
  return (
    <main>
      <h1>Mailing address</h1>
      <p className="intro">Step 2 of 3</p>
      <StepContent>
        <AddressForm />
      </StepContent>
    </main>
  )
}
