import { lazy, Suspense } from 'react'
import { showCuttingList, useCuttingListOpen } from '../ops/cutting-list-store'

const CuttingListModal = lazy(() => import('./CuttingListModal').then((mod) => ({ default: mod.CuttingListModal })))

export function CuttingListHost() {
  return useCuttingListOpen() ? <Suspense fallback={null}><CuttingListModal onClose={() => showCuttingList(false)} /></Suspense> : null
}
