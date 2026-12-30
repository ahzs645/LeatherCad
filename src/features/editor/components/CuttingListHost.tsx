import { lazy, Suspense } from 'react'
import { showCuttingList, useCuttingListOpen } from '../ops/cutting-list-store'

const CuttingListModal = lazy(() => import('./CuttingListModal').then((mod) => ({ default: mod.CuttingListModal })))

export function CuttingListHost() {
  const sheet = useCuttingListOpen()
  return sheet ? <Suspense fallback={null}><CuttingListModal sheet={sheet} onClose={() => showCuttingList(null)} /></Suspense> : null
}
