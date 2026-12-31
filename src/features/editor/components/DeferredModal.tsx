import { Suspense, useState, type ReactNode } from 'react'

/** Wait for first use before resolving a lazy import. Then leave the modal
 * mounted so closing and reopening it preserves its local form state. */
export function DeferredModal({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  if (!open && !mounted) return null
  return <Suspense fallback={null}>{children}</Suspense>
}
