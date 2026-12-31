import { useMemo } from 'react'
import type { DocFile } from '../cad/cad-types'
import { downloadFile } from '../editor-utils'
import { walletFileStem } from './compile'
import { studies, timeLabel, type StudyFrames } from './evidence'
import type { WalletRecipe } from './recipe'
import { walletReport, type WalletReport } from './report'
import { walletLabels } from './spec'

type ReviewProps = {
  doc: DocFile
  recipe: WalletRecipe
  frames?: StudyFrames
  onFrame: (id: string) => void
}

function FitTable({ report }: { report: WalletReport }) {
  const book = report.design === 'book'
  return (
    <div className="wr-fit">
      <table>
        <caption>One item at a time · Pocket checks and a separate pouch estimate</caption>
        <thead><tr><th>Opening</th><th>Test insert</th><th>Predicted fit</th></tr></thead>
        <tbody>{report.pockets.map((pocket) => {
          const test = pocket.id === 'bill-seam' ? (book ? 'jpy-10000' : 'note:154x68:') : 'card'
          const item = pocket.items.find(({ item }) => item.startsWith(test))
          if (!item) return null
          const clear = item.fits && item.overhangMm <= 0 && item.layers === 1
          const result = !item.fits ? 'Check ' + (item.blockedBy ?? 'clearance')
            : item.overhangMm > 0 ? item.overhangMm + ' mm overhang' : item.layers > 1 ? 'Fold once'
            : item.visibleMm > 0.3 ? item.visibleMm + ' mm exposed' : 'Fits inside'
          return (
            <tr key={pocket.id}>
              <td>{pocket.label}<small>{pocket.widthMm} mm clear</small></td>
              <td>{item.label}<small>{item.longMm} × {item.shortSideMm} mm</small></td>
              <td className={clear ? 'wr-okay' : 'wr-caution'}>{result}</td>
            </tr>
          )
        })}
          <tr>
            <td>{book ? 'Coin box' : 'Card pouch'}<small>{report.boxTest.widthMm} × {report.boxTest.heightMm} mm clear</small></td>
            <td>{report.boxTest.insert.label}<small>{report.boxTest.insert.widthMm} × {report.boxTest.insert.heightMm} mm</small></td>
            <td className={report.boxTest.clears ? 'wr-okay' : 'wr-caution'}>
              {report.boxTest.clears ? 'Clears rails' : 'Check size'}<small>Estimate only</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export function WalletReview({ doc, recipe, frames, onFrame }: ReviewProps) {
  const { spec, measurements } = recipe
  const study = studies[spec.design]
  const report = useMemo(() => walletReport(doc, spec), [doc, spec])
  const { dimensions, counts } = report
  const images = frames?.[spec.design]
  return (
    <article className="wr-review">
      <section>
        <div className="wr-row">
          <h3>Assembly check</h3>
          <button type="button" className="wr-button" onClick={() =>
            downloadFile(walletFileStem(spec) + '.report.json', JSON.stringify(report, null, 2), 'application/json')}>
            Save report
          </button>
        </div>
        <dl className="wr-totals">
          <div><dt>Connected pieces</dt><dd>{counts.connectedPieces} / {counts.pieces}</dd></div>
          <div><dt>Sewn joins</dt><dd>{counts.sewnJoins}</dd></div>
          <div><dt>Snap pairs</dt><dd>{counts.snapPairs}</dd></div>
          <div><dt>Fold lines</dt><dd>{counts.folds}</dd></div>
        </dl>
        {report.errors.map((message) => <p key={message} className="wr-warning" role="alert">{message}</p>)}
        {report.warnings.map((message) => <p key={message} className="wr-warning">{message}</p>)}
        {dimensions.emptyClosedPreviewMm && (
          <p><strong>Closed 3D model · {dimensions.emptyClosedPreviewMm.join(' × ')} mm</strong> (W × H × D).
            {' '}The {spec.widthMm} × {spec.heightMm} mm target sets the centre panel. This empty model includes the rounded folds, stitching and hardware.</p>
        )}
        <FitTable report={report} />
        <p className="wr-note">The empty model predicts {report.emptyClosure.verdict === 'flat' ? 'a flat closure' : report.emptyClosure.verdict === 'open' ? 'an obstruction' : 'a bulge'}.
          {' '}A loaded stack changes the fit. Check the pocket mouths and snap reach on a full-size mock-up.</p>
      </section>
      <section>
        <h3>Build a paper sample</h3>
        <p>The wrap is {dimensions.openLengthMm} mm long. Its two spines measure {dimensions.innerSpineMm} and {dimensions.outerSpineMm} mm.
          {' '}Check the outside size again with your intended contents.</p>
        <ol>{study.assembly.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="wr-warning">Try your actual stack in scrap leather. Transfer the mating snap centres under compression before punching. Check that no metal touches a card.</p>
      </section>
      <section>
        <div className="wr-row">
          <h3>Reference evidence</h3>
          <a href={study.source} target="_blank" rel="noopener noreferrer">{study.maker} ↗</a>
        </div>
        <p><strong>Published</strong> · {study.published}</p>
        <p><strong>Inferred</strong> · {study.inferred}</p>
        <div className="wr-observations">
          {study.frames.map((item) => (
            <div key={item.id}>
              {images?.[item.id] && (
                <button type="button" className="wr-still" onClick={() => onFrame(item.id)} title={'Measure ' + item.title}>
                  <img loading="lazy" src={images[item.id]} alt={item.title + ' at ' + timeLabel(item.time)} />
                  <span>Measure</span>
                </button>
              )}
              <div><small>{timeLabel(item.time)}</small><strong>{item.title}</strong><p>{item.note}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3>Measured dimensions</h3>
        {!measurements.length && <p>Choose Measure to calibrate a frame. Applied measurements and their sources appear here.</p>}
        {measurements.map(({ field, valueMm, method, source, timeSec, sensitivityMm, intervals }) => (
          <div className="wr-record" key={field}>
            <strong>{walletLabels[field]} · {valueMm} mm</strong>
            <p>{source}{timeSec !== undefined && ' at ' + timeLabel(timeSec)} · {method === 'plane' ? 'Four corners' : 'Known edge'}
              {intervals && intervals > 1 ? ' · ' + intervals + ' intervals' : ''}
              {sensitivityMm !== undefined && ' · ' + Number(sensitivityMm.toFixed(3)) + ' mm per pixel sensitivity'}</p>
          </div>
        ))}
        <p className="wr-note">A recipe stores the source label, time and calibration marks. Reopen the original file for another reading. Camera tilt and depth differences can exceed the one-pixel sensitivity.</p>
      </section>
    </article>
  )
}
