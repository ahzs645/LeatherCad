import { useTranslate } from '../hooks/useTranslate'
import { setOwnTool, useOwnTools, type Tool } from '../ops/making-tools'
import { saidText } from '../preview/cutting-list-sheet'

/** The tools this pattern takes, ticked where they are there already. */
export function ToolList({ tools }: { tools: readonly Tool[] }) {
  const t = useTranslate()
  const own = useOwnTools()
  if (tools.length === 0) return null
  const missing = tools.filter(({ key, isExtra }) => !own.has(key) && !isExtra).length
  return (
    <details className="tool-list" data-testid="tool-list">
      <summary>{t('Tools for this pattern')} <small>{own.size === 0 ? tools.length : missing === 0 ? t('all there') : t('{count} to get').replace('{count}', String(missing))}</small></summary>
      <p className="hint">{t('Tick what you have. It is remembered for every pattern.')}</p>
      {tools.map(({ key, said, isExtra }) => (
        <label key={key} className="layer-toggle-item">
          <input type="checkbox" checked={own.has(key)} onChange={(event) => setOwnTool(key, event.target.checked)} />
          <span>{saidText(said, t)}{isExtra && <small> ({t('if you have one')})</small>}</span>
        </label>
      ))}
    </details>
  )
}
