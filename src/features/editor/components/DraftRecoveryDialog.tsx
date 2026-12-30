import type { DraftRecoveryDialogProps } from '../hooks/useDraftRecovery'
import { useEditorLocale, useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'
import './DraftRecoveryDialog.css'

export function DraftRecoveryDialog(props: DraftRecoveryDialogProps) {
  const t = useTranslate(), locale = useEditorLocale()
  const open = props.loading || Boolean(props.draft)
  return <>
    {props.failure ? <aside className="draft-recovery-failure" role="alert">
      <span>{t(props.failure)}</span>
      <button onClick={props.onDownloadCurrent}>{t('Download current drawing')}</button>
      <button onClick={props.onRetry}>{t('Check stored drafts again')}</button>
      {props.canDismissFailure ? <button onClick={props.onDismissFailure}>{t('Dismiss')}</button> : null}
    </aside> : null}
    {open ? <div className="draft-recovery" onKeyDown={event => event.stopPropagation()}>
      {/* It has to be answered: no ×, no Escape, no click beside it. */}
      <ModalWindow
        title={t('Recover saved drawing')} onClose={() => undefined} closeOnEscape={false} closeOnBackdrop={false}
        footerStart={props.loading ? undefined : <button type="button" className="button-danger" onClick={() => { void props.onDiscard() }} disabled={props.busy}>{t('Discard stored drafts')}</button>}
        footer={props.loading ? undefined : <button type="button" className="button-primary" onClick={() => { void props.onRecover() }} disabled={props.busy || !props.draft?.snapshot}>{t('Recover')}</button>}
      >
        {props.loading ? <p role="status">{t('Checking saved drafts…')}</p> : <>
          <p>{t('A saved draft is available. Recover it, download a backup, or discard stored drafts and keep the current drawing. Automatic saving is paused until you choose.')}</p>
          {props.explicitTransfer ? <p>{t('Your explicitly opened project takes precedence. Recovery will replace it only if you choose Recover.')}</p> : null}
          {props.drafts.length > 1 || props.draft?.snapshot?.savedAt ? <div className="window-section">
            {props.drafts.length > 1 ? <label className="field-row"><span>{t('Saved draft')}</span><select value={props.selected} onChange={event => props.onSelect(Number(event.target.value))} disabled={props.busy}>
              {props.drafts.map((item, index) => <option key={item.key} value={index}>{item.snapshot?.reason === 'signin' ? t('Before sign-in') : t('Automatic save')}</option>)}
            </select></label> : null}
            {props.draft?.snapshot?.savedAt ? <p className="hint">{t('Saved')} {new Date(props.draft.snapshot.savedAt).toLocaleString(locale)}</p> : null}
          </div> : null}
          {props.error || props.draft?.error ? <p className="window-notice is-problem" role="alert">{t(props.error || props.draft?.error || '')}</p> : null}
          {props.draft?.warning ? <div className="window-notice is-problem window-section" role="alert"><p>{t(props.draft.warning)}</p><div className="button-row"><button type="button" onClick={props.onRetry} disabled={props.busy}>{t('Check stored drafts again')}</button></div></div> : null}
          <div className="button-row">
            <button type="button" onClick={props.onDownloadDraft} disabled={props.busy}>{t('Download saved draft')}</button>
            <button type="button" onClick={props.onDownloadCurrent} disabled={props.busy}>{t('Download current drawing')}</button>
          </div>
        </>}
      </ModalWindow>
    </div> : null}
  </>
}
