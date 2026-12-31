import type { ReactNode } from 'react'
import { useFaceJoinActions } from '../hooks/useFaceJoinActions'
import { useTranslate } from '../hooks/useTranslate'
import { setFaceJoinDraft, setFaceJoinSettings, useFaceJoinDraft } from '../ops/face-join-draft'
import type { PieceFace } from '../cad/cad-types'
import { ExpressionField } from './ExpressionField'
import { ClosureNote, HardwareToolFields, NextHardwareFields, SelectedHardwareFields } from './HardwareFields'
import { useSelectedPart } from '../hooks/useSelectedPart'

/** What can go through two pieces. A marker that is there already keeps its own kind and size. */
const FIXING_KINDS = ['rivet', 'snap', 'buckle', 'clasp', 'magnet', 'custom'] as const

const Group = ({ children }: { children: ReactNode }) => <div className="tool-option-group">{children}</div>

function LieFields({ side, faceDown, onChange }: {
  side: PieceFace
  faceDown: boolean
  onChange: (patch: { side?: PieceFace; faceDown?: boolean }) => void
}) {
  const t = useTranslate()
  return (
    <Group>
      <label className="tool-option-field">
        <span>{t('Lies on')}</span>
        <select value={side} data-testid="face-join-side" onChange={(event) => onChange({ side: event.target.value as PieceFace })}>
          <option value="front">{t('its front')}</option>
          <option value="back">{t('its back')}</option>
        </select>
      </label>
      <label className="tool-option-field" title={t('The front of this piece goes against the other one')}>
        <input type="checkbox" checked={faceDown} onChange={(event) => onChange({ faceDown: event.target.checked })} />
        <span>{t('Face down')}</span>
      </label>
    </Group>
  )
}

/** Settings for the join being made, in the row above the drawing. */
export function FaceJoinToolFields({ kind, onRunCommand }: { kind: 'fixing' | 'sewn'; onRunCommand: (command: string) => void }) {
  const t = useTranslate()
  const { draft, settings } = useFaceJoinDraft()
  const { find } = useFaceJoinActions()
  return (
    <>
      {kind === 'fixing' && <NextHardwareFields kinds={FIXING_KINDS} withHalf={false} />}
      <LieFields {...settings} onChange={setFaceJoinSettings} />
      <Group>
        {kind === 'sewn' && !draft && (
          <button type="button" onClick={find} title={t('Joins every piece whose stitch holes lie on those of a larger piece')}>
            {t('Find by stitch holes')}
          </button>
        )}
        {kind === 'sewn' && draft?.kind === 'sewn' && draft.ontoLines.length > 0 && (
          <button type="button" onClick={() => onRunCommand('finish')}>{t('Finish')}</button>
        )}
        {draft && <button type="button" onClick={() => setFaceJoinDraft(null)}>{t('Start again')}</button>}
      </Group>
    </>
  )
}

/** What can be set on the join that is picked. */
export function SelectedFaceJoinFields() {
  const t = useTranslate()
  const { listed, selected, update, remove } = useFaceJoinActions()
  if (!selected) return null
  const { join, letter, name } = selected
  const ends = new Set([join.pieceId, join.ontoPieceId])
  const alone = listed.filter(({ join: other }) => ends.has(other.pieceId) && ends.has(other.ontoPieceId)).length === 1
  return (
    <>
      <span className="tool-option-note" data-testid="face-join-selected"><strong>{letter}</strong> {name}</span>
      <LieFields side={join.side} faceDown={join.faceDown === true} onChange={(patch) => update(join.id, patch)} />
      <Group>
        {join.kind === 'fixing' && alone && (
          <ExpressionField label={t('Angle')} value={join.turnDeg ?? null} unit="°" placeholder={t('as it is')} testId="face-join-angle" onCommit={(value) => update(join.id, { turnDeg: value })} />
        )}
        {join.kind === 'sewn' && (
          <label className="tool-option-field" title={t('Lays the piece on the same lines from their other end')}>
            <input type="checkbox" checked={join.turned === true} onChange={(event) => update(join.id, { turned: event.target.checked })} />
            <span>{t('Other way round')}</span>
          </label>
        )}
        <button type="button" className="tool-option-danger" onClick={() => remove(join.id)}>{t('Delete join')}</button>
      </Group>
      <ClosureNote joinId={join.id} />
    </>
  )
}

/** The same settings on a phone, which has no tool bar above the drawing. */
export function MobileFaceJoinBar({ tool, onRunCommand }: { tool: string | undefined; onRunCommand: (command: string) => void }) {
  const t = useTranslate()
  const { selected } = useFaceJoinActions()
  const part = useSelectedPart()
  const making = tool === 'face-fixing' ? 'fixing' : tool === 'face-sew' ? 'sewn' : null
  if (!making && tool !== 'hardware' && !(tool === 'pan' && (selected || part))) return null
  return (
    <div className="tool-options-bar mobile-face-join-bar" role="toolbar" aria-label={t('Face join')}>
      {making
        ? <FaceJoinToolFields kind={making} onRunCommand={onRunCommand} />
        : tool === 'hardware' ? <HardwareToolFields /> : part ? <SelectedHardwareFields /> : <SelectedFaceJoinFields />}
    </div>
  )
}

/** Every join of a piece to a face, for the phone's list of pieces and seams. */
export function FaceJoinList() {
  const t = useTranslate()
  const { listed, selected, select, remove, find } = useFaceJoinActions()
  return (
    <>
      <h3 className="mobile-pieces-heading">{`${t('Face joins')} (${listed.length})`}</h3>
      <div className="mobile-pieces-actions">
        <button type="button" onClick={find}>{t('Find by stitch holes')}</button>
      </div>
      {listed.length === 0 ? (
        <p className="hint">{t('To lay a piece on the face of another, pick the tool Rivet, snap or clasp, or Sew onto a face.')}</p>
      ) : (
        <ul className="mobile-pieces-list">
          {listed.map(({ join, letter, name }) => (
            <li key={join.id}>
              <button type="button" className={selected?.join.id === join.id ? 'active' : ''} onClick={() => select(join.id)}>
                <span>{`${letter}. ${name}`}</span>
                <span className="mobile-pieces-meta">{t(join.kind === 'fixing' ? 'fixing' : 'sewn')}</span>
              </button>
              <button type="button" className="mobile-pieces-delete" aria-label={`${t('Delete join')} ${letter}`} onClick={() => remove(join.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
