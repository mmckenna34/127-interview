import { StepContent } from '../step-content'
import { PersonalInformationForm } from './personal-information-form'

export default function PersonalInformationPage() {
  return (
    <main>
      <h1>Personal information</h1>
      <p className="intro">Step 1 of 3</p>
      <StepContent>
        <PersonalInformationForm />
      </StepContent>
    </main>
  )
}
