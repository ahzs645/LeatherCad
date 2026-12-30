import type { EdgeSealer, PieceEdgeFinish } from '../cad/cad-types'
import { DEFAULT_EDGE_PAINT_COLOR } from '../editor-constants'
import { EDGE_COLORS, EDGE_SEALERS, edgeColor, edgeKind, withEdge, type EdgeKind } from '../ops/edge-finish'
import { OwnColor } from './OwnColor'

/** How cut edges are finished, coloured and sealed. Null: the pieces shown differ. */
export function EdgeFinishFields({ finish, onChange }: { finish: PieceEdgeFinish | null; onChange: (change: (finish: PieceEdgeFinish | undefined) => PieceEdgeFinish) => void }) {
  const set = (change: Parameters<typeof withEdge>[1]) => onChange((previous) => withEdge(previous, change))
  const kind = finish && edgeKind(finish)
  const color = finish && edgeColor(finish)
  return (
    <>
      <label className="field-row">
        <span>Edge finish</span>
        <select aria-label="Edge finish" value={kind ?? ''} onChange={(event) => set({ kind: event.target.value as EdgeKind })}>
          {kind === null && <option value="" disabled>Different per piece</option>}
          <option value="raw">Left raw</option>
          <option value="burnish">Burnished</option>
          <option value="paint">Edge paint</option>
        </select>
      </label>
      {finish && kind !== 'raw' && (
        <>
          <div className="edge-colors" role="group" aria-label="Edge colour">
            {kind === 'burnish' && (
              <button type="button" className="edge-color-own" aria-pressed={color === null} onClick={() => set({ color: undefined })}>Leather’s own</button>
            )}
            {EDGE_COLORS.map((entry) => (
              <button key={entry.color} type="button" aria-label={entry.label} title={entry.label} aria-pressed={color === entry.color} style={{ background: entry.color }} onClick={() => set({ color: entry.color })} />
            ))}
            <OwnColor label="Another edge colour" value={color ?? DEFAULT_EDGE_PAINT_COLOR} onPick={(picked) => set({ color: picked })} />
          </div>
          <label className="field-row">
            <span>Sealed with</span>
            <select aria-label="Sealed with" value={finish.sealer ?? 'none'} onChange={(event) => set({ sealer: event.target.value as EdgeSealer })}>
              {Object.entries(EDGE_SEALERS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </>
      )}
    </>
  )
}
