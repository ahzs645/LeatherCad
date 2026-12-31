import type { ComponentProps } from 'react'
import { ModalWindow } from '../components/ModalWindow'
import { useTranslate } from '../hooks/useTranslate'
import { traceCalibratedFrame } from '../ops/photo-trace/photo-trace-store'
import { dataUrlToUint8Array } from '../ops/tracing-asset-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { showWalletStudio } from './studio-store'
import { WalletStudio } from './WalletStudio'

function close() {
  showWalletStudio(null)
}

export default function WalletStudioWindow({ onOpen, ...props }: ComponentProps<typeof WalletStudio>) {
  const t = useTranslate()
  const current = useOptionalEditorDocumentApi()?.state
  return (
    <ModalWindow title={t('Wallet studio')} className="wallet-studio-window" size="xl"
      onClose={close} closeOnBackdrop={false} data-testid="wallet-studio-window">
      <WalletStudio {...props} hasDrawing={!!current?.shapes.length} onTrace={(frame, size) => {
        const file = new File([dataUrlToUint8Array(frame.url)], 'Wallet reference.jpg', { type: 'image/jpeg' })
        traceCalibratedFrame({ file, size }, close)
      }} onOpen={(doc) => {
        onOpen?.(doc)
        close()
      }} />
    </ModalWindow>
  )
}
