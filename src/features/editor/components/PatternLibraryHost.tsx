import { lazy, Suspense, type ComponentProps } from 'react'
import { usePatternLibraryOpen } from '../ops/pattern-library-store'

const PatternLibraryModal = lazy(() => import('./PatternLibraryModal').then((mod) => ({ default: mod.PatternLibraryModal })))

export function PatternLibraryHost(props: ComponentProps<typeof PatternLibraryModal>) {
  return usePatternLibraryOpen() ? <Suspense fallback={null}><PatternLibraryModal {...props} /></Suspense> : null
}
