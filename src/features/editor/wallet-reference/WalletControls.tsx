import { useState, type KeyboardEvent } from 'react'
import { studies } from './evidence'
import { walletDimensions as foldGeometry } from './pattern-layout'
import { dimensionSource, type WalletRecipe } from './recipe'
import { walletLabels, walletRanges, type WalletDesign, type WalletDimension, type WalletSpec } from './spec'

type Finish = Pick<WalletSpec, 'leatherColor' | 'threadColor' | 'liningColor' | 'metal'>
const finish = (leatherColor: string, threadColor: string, liningColor = leatherColor, metal: WalletSpec['metal'] = 'nickel'): Finish =>
  ({ leatherColor, threadColor, liningColor, metal })
const finishes: Array<[string, Finish]> = [
  ['Oxblood', finish('#49232a', '#9a6962')], ['Ink', finish('#27282a', '#716d63')],
  ['Saddle', finish('#aa5c30', '#ebc18a')], ['Pine', finish('#26483e', '#b0ae89')],
  ['Indigo', finish('#27394d', '#8a9eb3')], ['Sand', finish('#c49771', '#efe0be')],
  ['Mustard and pine', finish('#e0921f', '#e3b04e', '#2c3a33', 'brass')],
]
const wears = (spec: WalletSpec, look: Finish) => (Object.keys(look) as Array<keyof Finish>).every((key) => spec[key] === look[key])

type Controls = {
  recipe: WalletRecipe
  onChange: (changes: Partial<Omit<WalletSpec, 'design'>>) => void
  onDesign: (design: WalletDesign) => void
  onReset: () => void
  onUndo: () => void
  canUndo: boolean
  onNotice: (text: string) => void
}

function Drawing({ design }: { design: WalletDesign }) {
  const book = design === 'book'
  return (
    <svg className="wr-sketch" aria-hidden="true" viewBox="0 0 94 72" fill="none">
      <g transform="translate(4 4) rotate(-6 43 32)">
        <rect x="4" y="7" width="80" height="55" rx="7" fill="#221f1d" opacity=".14" />
        <rect x="2" y="3" width="80" height="55" rx="6" fill={book ? '#1d2622' : '#5a271e'} />
        <rect x="4" y="1" width="78" height="54" rx="5" fill={book ? '#2c3a33' : '#62323a'} />
        <path d="M7 5v42q0 5 6 5h59q7 0 7-6V4" stroke={book ? '#e3b04e' : '#deaa8e'} strokeDasharray="2 1.7" strokeWidth="0.9" />
        {book && <><path d="M3 6h79v28q0 9-10 9H15Q3 43 3 32Z" fill="#b97512" /><path d="M6 8v23q0 9 10 9h56q7 0 7-6V8" stroke="#f6d48a" strokeDasharray="2 1.7" /></>}
        <path d="M2 6q0-5 5-5h70q5 0 5 5v18q0 10-13 10H15Q2 34 2 24Z" fill="#191311" opacity=".5" />
        <path d="M2 5q0-5 5-5h70q5 0 5 5v16q0 10-13 10H15Q2 31 2 21Z" fill={book ? '#e0921f' : '#53282f'} />
        <path d="M5 7v13q0 8 10 8h54q10 0 10-8V7" stroke={book ? '#f6d48a' : '#deaa8e'} strokeDasharray="2 1.7" strokeWidth="0.9" />
        <path d="M7 1h69" stroke="#fff" opacity=".28" />
      </g>
    </svg>
  )
}

function Dimension({ field, recipe, onChange, onNotice }: Pick<Controls, 'recipe' | 'onChange' | 'onNotice'> & { field: WalletDimension }) {
  const { min, max, step } = walletRanges[field]
  const value = recipe.spec[field]
  const source = dimensionSource(recipe, field)
  const [draft, setDraft] = useState<string | null>(null)
  const commit = (input: HTMLInputElement) => {
    const next = input.valueAsNumber
    setDraft(null)
    if (!Number.isFinite(next) || next < min || next > max) {
      onNotice(walletLabels[field] + ' must be ' + min + '–' + max + ' mm. Kept ' + value + ' mm.')
    } else if (next !== value) onChange({ [field]: Math.round(next * 100) / 100 })
  }
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur()
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const from = event.currentTarget.valueAsNumber
      const changed = (Number.isFinite(from) ? from : value) + (event.key === 'ArrowUp' ? step : -step)
      setDraft(String(Math.max(min, Math.min(max, Math.round(changed * 100) / 100))))
    }
  }
  return (
    <label className="wr-dimension" title={source + ' · ' + min + '–' + max + ' mm'}>
      <span><i className={'wr-dot wr-' + source} /><span className="wr-sr">{source} </span>{walletLabels[field]}</span>
      <span className="wr-number">
        <input type="number" inputMode="decimal" aria-label={walletLabels[field] + ' (mm)'} min={min} max={max} step="any"
          value={draft ?? value} onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={handleKey} onBlur={(event) => commit(event.currentTarget)} />
        <span aria-hidden="true">mm</span>
      </span>
    </label>
  )
}

export function WalletControls(props: Controls) {
  const { recipe, onDesign, onChange } = props
  const { spec } = recipe
  const dim = (field: WalletDimension) => <Dimension key={field} field={field} recipe={recipe} onChange={onChange} onNotice={props.onNotice} />
  const lengths = foldGeometry(spec)
  return (
    <aside className="wr-controls" aria-label="Wallet settings">
      <section>
        <div className="wr-row">
          <h3>Construction</h3>
          <div className="wr-inline">
            <button type="button" className="wr-link" disabled={!props.canUndo} onClick={props.onUndo}>Undo</button>
            <button type="button" className="wr-link" onClick={props.onReset}>Reset</button>
          </div>
        </div>
        <div className="wr-choices">
          {(['trifold', 'book'] as const).map((choice) => (
            <button type="button" className="wr-choice" key={choice} aria-pressed={choice === spec.design}
              onClick={() => onDesign(choice)}>
              <Drawing design={choice} />
              <strong>{studies[choice].name}</strong>
              <small>{studies[choice].label}</small>
            </button>
          ))}
        </div>
      </section>
      <section>
        <div className="wr-row"><h3>Dimensions</h3><small>Flat length {Number(lengths.openMm.toFixed(1))} mm</small></div>
        {dim('widthMm')}{dim('heightMm')}{dim('thicknessMm')}
        <details className="wr-advanced">
          <summary>Folds, seams &amp; hardware</summary>
          {dim('radiusMm')}{dim('gussetMm')}{dim('foldAllowanceMm')}{dim('seamInsetMm')}{dim('stitchPitchMm')}{dim('snapDiameterMm')}
          <p>Snap size sets the cap diameter. Test the post and hole size on a scrap first.</p>
        </details>
        <div className="wr-legend" aria-label="Dimension sources">
          {['Maker', 'Estimated', 'Measured', 'Edited'].map((label) => (
            <span key={label}><i className={'wr-dot wr-' + label} />{label}</span>
          ))}
        </div>
      </section>
      <section>
        <div className="wr-row">
          <h3>Opening</h3>
          <div className="wr-segment" role="group" aria-label="Bill opening">
            {(['left', 'right'] as const).map((hand) => (
              <button type="button" key={hand} aria-pressed={spec.hand === hand} onClick={() => onChange({ hand })}>
                {hand === 'left' ? 'Left' : 'Right'}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section>
        <div className="wr-row"><h3>Finish</h3><small>{finishes.find(([, look]) => wears(spec, look))?.[0] ?? 'Custom'}</small></div>
        <div className="wr-swatches" role="group" aria-label="Leather and thread combinations">
          {finishes.map(([name, look]) => (
            <button key={name} type="button" title={name} aria-label={name}
              aria-pressed={wears(spec, look)} onClick={() => onChange(look)}>
              <span style={{ background: `linear-gradient(150deg, ${look.leatherColor} 55%, ${look.liningColor} 55%)`, color: look.threadColor }} />
            </button>
          ))}
        </div>
        <div className="wr-colors">
          <label><input type="color" value={spec.leatherColor} onChange={(event) => onChange({ leatherColor: event.target.value })} />Leather</label>
          <label><input type="color" value={spec.liningColor} onChange={(event) => onChange({ liningColor: event.target.value })} />Lining</label>
          <label><input type="color" value={spec.threadColor} onChange={(event) => onChange({ threadColor: event.target.value })} />Thread</label>
          <div className="wr-segment" role="group" aria-label="Snap metal">
            {(['nickel', 'brass'] as const).map((metal) => (
              <button type="button" key={metal} aria-pressed={spec.metal === metal} onClick={() => onChange({ metal })}>
                {metal === 'nickel' ? 'Nickel' : 'Brass'}
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  )
}
