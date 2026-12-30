import { lazy, Suspense } from 'react'
import { showClosureLibrary, useClosureLibraryOpen } from '../ops/closure-library-store'

const ClosureLibraryModal = lazy(() => import('./ClosureLibraryModal').then((mod) => ({ default: mod.ClosureLibraryModal })))

export function ClosureLibraryHost() {
  return useClosureLibraryOpen() ? <Suspense fallback={null}><ClosureLibraryModal onClose={() => showClosureLibrary(false)} /></Suspense> : null
}
