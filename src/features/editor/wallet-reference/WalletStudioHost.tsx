import { lazy, Suspense, useState } from 'react'
import type { DocFile } from '../cad/cad-types'
import type { WalletSession } from './WalletStudio'
import { useWalletStudio } from './studio-store'

const StudioWindow = lazy(() => import('./WalletStudioWindow'))

export function WalletStudioHost({ onOpen }: { onOpen: (doc: DocFile) => void }) {
  const design = useWalletStudio()
  const [session, setSession] = useState<WalletSession>()
  return design ? (
    <Suspense fallback={null}>
      <StudioWindow initialDesign={design === 'resume' ? undefined : design} onOpen={onOpen} session={session} onSession={setSession} />
    </Suspense>
  ) : null
}
