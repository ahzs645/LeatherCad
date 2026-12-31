import type { WalletInitialPose } from './WalletPreview'

/** Starting poses chosen by visual observation, only for the supplied study's known stills. */
export function comparisonPose(frame?: string): WalletInitialPose | undefined {
  switch (frame) {
    case 'external': return { motion: 'open', amount: 100, back: true, inserts: true }
    case 'notes': return { motion: 'open', amount: 96, back: true, inserts: true }
    case 'page': return { motion: 'page', amount: 89, inserts: true }
    case 'pouch': case 'hidden': return { motion: 'pocket', amount: 100, inserts: true, showId: frame === 'hidden' }
    case 'slip': return { motion: 'open', amount: 100, inserts: true }
    case 'fold': return { motion: 'open', amount: 67 }
    case 'closed': return { motion: 'open', amount: 0 }
    case 'open': return { motion: 'open', amount: 100 }
  }
}
