import { StepContent } from '../step-content'
import { AdditionalInformationForm } from './additional-information-form'

export default function AdditionalInformationPage() {
  return (
    <main>
      <h1>Additional information</h1>
      <p className="intro">Step 3 of 3</p>
      <StepContent finalStep>
        <AdditionalInformationForm />
      </StepContent>
    </main>
  )
}
