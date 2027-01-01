import { createRoot } from 'react-dom/client'
import type { StudyFrames } from './evidence'
import { WalletStudio } from './WalletStudio'

const frames = JSON.parse(document.getElementById('wallet-frames')?.textContent || '{}') as StudyFrames
const design = location.hash === '#book' ? 'book' : 'trifold'
createRoot(document.getElementById('wallet-root')!).render(<WalletStudio initialDesign={design} frames={frames} />)
