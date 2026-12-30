import { useId, useRef, type ReactNode, type RefObject } from 'react'
import { useModalDialogFocus } from '../hooks/useModalDialogFocus'
import { useTranslate } from '../hooks/useTranslate'

export type ModalWindowProps = {
  /** Already translated. */
  title: ReactNode
  onClose: () => void
  children: ReactNode
  /** How wide it may get: a question, a form, a form beside a picture, a whole table. */
  size?: 's' | 'm' | 'l' | 'xl'
  /** One line under the title that says what the window is for. */
  subtitle?: ReactNode
  /** Beside the title: a unit, a search, tabs. */
  headerExtra?: ReactNode
  /** The buttons, last one the action. None for a window whose settings hold at once. */
  footer?: ReactNode
  /** What goes at the other end of the footer: what cannot be undone, or a note. */
  footerStart?: ReactNode
  className?: string
  closeOnEscape?: boolean
  closeOnBackdrop?: boolean
  dialogRef?: RefObject<HTMLDivElement | null>
  initialFocusRef?: RefObject<HTMLElement | null>
  'data-testid'?: string
}

/** The one frame every window has; see docs/INTERFACE_STANDARD.md. Mount it only while it is open. */
export function ModalWindow({
  title, onClose, children, size = 'm', subtitle, headerExtra, footer, footerStart, className,
  closeOnEscape, closeOnBackdrop = true, dialogRef, initialFocusRef, 'data-testid': testId,
}: ModalWindowProps) {
  const t = useTranslate()
  const titleId = useId()
  const ownRef = useRef<HTMLDivElement>(null)
  const ref = dialogRef ?? ownRef
  const bodyRef = useRef<HTMLDivElement>(null)
  useModalDialogFocus({ dialogRef: ref, open: true, onClose, closeOnEscape, initialFocusRef: initialFocusRef ?? bodyRef })
  return (
    <div className="modal-backdrop" role="presentation" onClick={closeOnBackdrop ? onClose : undefined}>
      <div
        className={`window window-${size}${className ? ` ${className}` : ''}`}
        role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={ref} data-testid={testId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="window-header">
          <div className="window-title">
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {headerExtra}
          <button type="button" className="window-close" aria-label={t('Close')} title={t('Close')} onClick={onClose}><span aria-hidden="true">×</span></button>
        </header>
        <div className="window-body" ref={bodyRef} tabIndex={-1}>{children}</div>
        {(footer || footerStart) && (
          <footer className="window-footer">
            {footerStart && <div className="window-footer-start">{footerStart}</div>}
            {footer}
          </footer>
        )}
      </div>
    </div>
  )
}
