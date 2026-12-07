import type { ReactNode } from 'react'
import { IntakeDraftProvider } from './intake-draft'

export default function IntakeLayout({ children }: { children: ReactNode }) {
  return <IntakeDraftProvider>{children}</IntakeDraftProvider>
}
