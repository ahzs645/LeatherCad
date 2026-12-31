import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import type { DocFile } from '../cad/cad-types'
import {
  appendAssistantTurn,
  appendUserTurn,
  EMPTY_AI_BUILDER_HISTORY,
} from '../ai-builder/ai-builder-history'
import { compileAiBuilderDocument } from '../ai-builder/ai-builder-compile'
import { parseAiBuilderDocument } from '../ai-builder/ai-builder-parse'
import { renderAiBuilderTurnPrompt } from '../ai-builder/ai-builder-prompt-turn'
import { AI_BUILDER_DEFAULT_REQUEST } from '../ai-builder/ai-builder-schema'
import type {
  AiBuilderCompileResult,
  AiBuilderValidationError,
} from '../ai-builder/ai-builder-types'
import {
  getAiAgentStatus,
  startAiAgentTurn,
  type AiAgentEvent,
  type AiAgentStatus,
  type AiAgentTurnController,
} from '../ai-builder/ai-agent-client'
import { ModalWindow } from './ModalWindow'
import './AiBuilderModal.css'

/**
 * How many times a turn may be handed its own preflight errors and asked again.
 *
 * Two, because the first repair is where nearly all of the gain is — the model
 * is being told about mistakes it can see the fix for — and a model that has
 * failed the same document twice is not converging, it is guessing. Each pass
 * costs a full generation, so the cap is what keeps a bad prompt from becoming
 * an unbounded bill.
 */
const MAX_REPAIR_PASSES = 2

type AiBuilderModalProps = {
  open: boolean
  onClose: () => void
  onLoadDocument: (doc: DocFile, documentName: string) => void
  onInsertDocument: (doc: DocFile, documentName: string) => void
  onSetStatus: (message: string) => void
}

type ValidationState =
  | {
      kind: 'invalid'
      errors: AiBuilderValidationError[]
    }
  | {
      kind: 'valid'
      documentName: string
      compileResult: AiBuilderCompileResult
    }

type AiBuilderValidationOptions = {
  remember?: boolean
  preview?: boolean
}

const agentName = ({ mode, model }: { mode: string; model?: string | null }) => (model ? `${mode} (${model})` : mode)

function leftAfterRepair(errors: number, passes: number) {
  if (passes === 1) return errors === 1 ? 'Completed with {count} preflight error left after {passes} repair pass' : 'Completed with {count} preflight errors left after {passes} repair pass'
  return errors === 1 ? 'Completed with {count} preflight error left after {passes} repair passes' : 'Completed with {count} preflight errors left after {passes} repair passes'
}

async function copyTextToClipboard(value: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value)
    return
  }

  if (typeof document === 'undefined') {
    throw new Error('Clipboard is unavailable')
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  textarea.style.pointerEvents = 'none'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  document.body.removeChild(textarea)
  if (!copied) {
    throw new Error('Copy command failed')
  }
}

export function AiBuilderModal({
  open,
  onClose,
  onLoadDocument,
  onInsertDocument,
  onSetStatus,
}: AiBuilderModalProps) {
  const t = useTranslate()
  const requestRef = useRef<HTMLTextAreaElement | null>(null)
  const [request, setRequest] = useState('')
  const [rawJson, setRawJson] = useState('')
  // `handleAgentEvent` is handed to the socket once and closes over the render
  // it was made in, so the repair pass reads the JSON through a ref rather than
  // the state it would otherwise see a turn out of date.
  const rawJsonRef = useRef('')
  const [history, setHistory] = useState(EMPTY_AI_BUILDER_HISTORY)
  const [lastHistoryRawJson, setLastHistoryRawJson] = useState('')
  const [validationState, setValidationState] = useState<ValidationState | null>(null)
  const [agentStatus, setAgentStatus] = useState<AiAgentStatus>({
    available: false,
    mode: 'checking',
    model: null,
    livePreview: false,
  })
  const [agentRunning, setAgentRunning] = useState(false)
  const [agentLog, setAgentLog] = useState<string[]>([])
  const agentControllerRef = useRef<AiAgentTurnController | null>(null)
  /** Repair passes already spent on the request currently running. */
  const repairsSpentRef = useRef(0)
  /** What the last validated snapshot got wrong, in the app's own words. */
  const lastIssuesRef = useRef<string[]>([])
  /** The request the running turn is serving, so a repair can restate it. */
  const runningRequestRef = useRef('')
  const promptPreview = useMemo(() => renderAiBuilderTurnPrompt({ history, request }), [history, request])
  const savedDocumentCount = history.turns.filter((turn) => turn.role === 'assistant').length

  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false
    const checkingTimer = window.setTimeout(() => {
      if (!cancelled) {
        setAgentStatus((current) => ({ ...current, mode: 'checking' }))
      }
    }, 0)
    void getAiAgentStatus().then((status) => {
      if (!cancelled) {
        setAgentStatus(status)
      }
    }, () => undefined)
    return () => {
      cancelled = true
      window.clearTimeout(checkingTimer)
    }
  }, [open])

  useEffect(() => () => {
    agentControllerRef.current?.stop()
  }, [])

  useEffect(() => {
    if (!open) {
      agentControllerRef.current?.stop()
      agentControllerRef.current = null
    }
  }, [open])

  if (!open) {
    return null
  }

  const appendAgentLog = (message: string) => {
    setAgentLog((current) => [...current.slice(-7), message])
  }

  const validateAiBuilderJson = (nextRawJson: string, options: AiBuilderValidationOptions = {}) => {
    if (nextRawJson.trim().length === 0) {
      setValidationState({
        kind: 'invalid',
        errors: [{ path: '$', message: t('paste AI Builder JSON before validating') }],
      })
      onSetStatus(t('Paste AI Builder JSON before validating'))
      return false
    }

    const parseResult = parseAiBuilderDocument(nextRawJson)
    if (!parseResult.ok) {
      setValidationState({
        kind: 'invalid',
        errors: parseResult.errors,
      })
      onSetStatus(fillText(t(parseResult.errors.length === 1 ? 'AI Builder validation failed with {count} error' : 'AI Builder validation failed with {count} errors'), { count: parseResult.errors.length }))
      lastIssuesRef.current = parseResult.errors.map((error) => `${error.path}: ${error.message}`)
      return false
    }

    const compileResult = compileAiBuilderDocument(parseResult.document)
    lastIssuesRef.current = compileResult.preflight
      .filter((issue) => issue.severity === 'error')
      .map((issue) => `${issue.code}${issue.ref ? ` (${issue.ref})` : ''}: ${issue.message}`)
    const normalizedRawJson = nextRawJson.trim()
    if (options.remember && normalizedRawJson !== lastHistoryRawJson) {
      const historyRequest = request.trim() || AI_BUILDER_DEFAULT_REQUEST
      setHistory((currentHistory) => appendAssistantTurn(appendUserTurn(currentHistory, historyRequest), normalizedRawJson))
      setLastHistoryRawJson(normalizedRawJson)
    }
    setValidationState({
      kind: 'valid',
      documentName: parseResult.document.document_name,
      compileResult,
    })
    if (options.preview) onLoadDocument(compileResult.doc, parseResult.document.document_name)
    const { shapeCount: shapes, patternPieceCount: pieces, stitchHoleCount: holes, preflightErrorCount: errors } = compileResult.summary
    onSetStatus(fillText(t(options.preview
      ? 'Live AI preview loaded ({shapes} shapes, {pieces} pieces, {holes} stitch holes, {errors} preflight errors)'
      : 'AI Builder JSON is valid ({shapes} shapes, {pieces} pieces, {holes} stitch holes, {errors} preflight errors)'), { shapes, pieces, holes, errors }))
    return true
  }

  const handleAgentEvent = (event: AiAgentEvent) => {
    switch (event.type) {
      case 'agent.status':
        setAgentStatus({
          available: event.available,
          mode: event.mode,
          model: event.model,
          livePreview: event.livePreview,
        })
        break
      case 'turn.started':
        appendAgentLog(fillText(t('Started {agent}'), { agent: agentName(event) }))
        onSetStatus(t('Native AI agent started'))
        break
      case 'agent.progress':
        appendAgentLog(event.message)
        break
      case 'template.snapshot': {
        setRawJson(event.rawJson)
        rawJsonRef.current = event.rawJson
        const valid = validateAiBuilderJson(event.rawJson, {
          remember: event.final,
          preview: true,
        })
        appendAgentLog(fillText(t(valid
          ? event.final ? 'Loaded snapshot {stage} final' : 'Loaded snapshot {stage}'
          : event.final ? 'Rejected snapshot {stage} final' : 'Rejected snapshot {stage}'), { stage: event.stage }))
        break
      }
      case 'turn.completed': {
        setAgentRunning(false)
        // The whole point of compiling in the browser is that the app already
        // knows what is wrong with what just arrived. Hand it back rather than
        // only showing it to whoever is watching, and let the agent try again.
        const issues = lastIssuesRef.current
        if (issues.length > 0 && repairsSpentRef.current < MAX_REPAIR_PASSES) {
          repairsSpentRef.current += 1
          appendAgentLog(fillText(t(issues.length === 1
            ? 'Completed with {count} preflight error; repair pass {pass} of {passes}'
            : 'Completed with {count} preflight errors; repair pass {pass} of {passes}'), { count: issues.length, pass: repairsSpentRef.current, passes: MAX_REPAIR_PASSES }))
          onSetStatus(fillText(t(issues.length === 1 ? 'Native AI agent repairing {count} preflight error' : 'Native AI agent repairing {count} preflight errors'), { count: issues.length }))
          startTurn(runningRequestRef.current, {
            currentJson: rawJsonRef.current.trim().length > 0 ? rawJsonRef.current.trim() : undefined,
            preflightIssues: issues,
          })
          break
        }
        appendAgentLog(issues.length > 0
          ? fillText(t(leftAfterRepair(issues.length, repairsSpentRef.current)), { count: issues.length, passes: repairsSpentRef.current })
          : t('Completed'))
        onSetStatus(t('Native AI agent completed'))
        break
      }
      case 'turn.failed':
        setAgentRunning(false)
        appendAgentLog(fillText(t('Failed: {reason}'), { reason: event.message }))
        onSetStatus(fillText(t('Native AI agent failed: {reason}'), { reason: event.message }))
        break
    }
  }

  const startTurn = (agentRequest: string, options: { currentJson?: string; preflightIssues?: string[] } = {}) => {
    runningRequestRef.current = agentRequest
    // A turn that produces no snapshot at all must not be judged on the last
    // turn's findings, or a failed repair would loop against stale errors.
    lastIssuesRef.current = []
    setAgentRunning(true)
    appendAgentLog(t('Connecting to native agent'))
    agentControllerRef.current = startAiAgentTurn({
      request: agentRequest,
      currentJson: options.currentJson,
      preflightIssues: options.preflightIssues,
      onEvent: handleAgentEvent,
      onError: (message) => {
        setAgentRunning(false)
        appendAgentLog(fillText(t('Error: {reason}'), { reason: t(message) }))
        onSetStatus(t(message))
      },
      onClose: () => {
        setAgentRunning(false)
      },
    })
  }

  const handleRunNativeAgent = () => {
    if (agentRunning) {
      return
    }
    repairsSpentRef.current = 0
    setAgentLog([])
    setValidationState(null)
    startTurn(request.trim() || AI_BUILDER_DEFAULT_REQUEST, {
      currentJson: rawJson.trim().length > 0 ? rawJson.trim() : undefined,
    })
  }

  const handleStopNativeAgent = () => {
    agentControllerRef.current?.stop()
    agentControllerRef.current = null
    setAgentRunning(false)
    appendAgentLog(t('Stopped'))
    onSetStatus(t('Native AI agent stopped'))
  }

  const handleCopyPrompt = async () => {
    try {
      await copyTextToClipboard(promptPreview)
      onSetStatus(t('AI Builder prompt copied'))
    } catch (error) {
      onSetStatus(fillText(t('Could not copy AI Builder prompt: {reason}'), { reason: t(error instanceof Error ? error.message : 'unknown error') }))
    }
  }

  const handleValidate = () => {
    validateAiBuilderJson(rawJson, { remember: true })
  }

  const handleResetHistory = () => {
    setHistory(EMPTY_AI_BUILDER_HISTORY)
    setLastHistoryRawJson('')
    onSetStatus(t('AI Builder refinement context reset'))
  }

  const handleLoadDocument = () => {
    if (!validationState || validationState.kind !== 'valid') {
      return
    }
    onLoadDocument(validationState.compileResult.doc, validationState.documentName)
    onClose()
  }

  const handleInsertDocument = () => {
    if (!validationState || validationState.kind !== 'valid') {
      return
    }
    onInsertDocument(validationState.compileResult.doc, validationState.documentName)
    onClose()
  }

  const valid = validationState?.kind === 'valid' ? validationState : null
  const summary = valid?.compileResult.summary
  const facts: Array<[string, string | number]> = valid && summary ? [
    [t('Document'), valid.documentName],
    [t('Layers'), summary.layerCount],
    [t('Entities'), summary.entityCount],
    [t('Shapes'), summary.shapeCount],
    [t('Fold lines'), summary.foldCount],
    [t('Stitch holes'), summary.stitchHoleCount],
    [t('Pieces'), summary.patternPieceCount],
    [t('Seams'), summary.seamConnectionCount],
    [t('Hardware'), summary.hardwareMarkerCount],
    [t('Refs'), valid.compileResult.refs.length],
    [t('Preflight errors / warnings'), `${summary.preflightErrorCount} / ${summary.preflightWarningCount}`],
  ] : []

  return (
    <ModalWindow
      title={t('AI builder')} size="l" onClose={onClose} initialFocusRef={requestRef}
      subtitle={savedDocumentCount > 0 ? fillText(t(savedDocumentCount === 1 ? '{count} saved refinement turn' : '{count} saved refinement turns'), { count: savedDocumentCount }) : t('Prompt out, JSON in')}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" onClick={handleInsertDocument} disabled={!valid}>{t('Insert into current')}</button>
        <button type="button" className="button-primary" onClick={handleLoadDocument} disabled={!valid}>{t('Load as document')}</button>
      </>}
    >
      <div className="window-section">
        <h3>{t('Request')}</h3>
        <p className="hint">
          {t('Describe the pattern, copy the generated prompt into any AI service, then paste the returned JSON here for strict validation and import.')}
        </p>
        <label className="field-stack" htmlFor="ai-builder-request">
          <span>{t('Pattern description')}</span>
          <textarea
            ref={requestRef}
            id="ai-builder-request"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder={t('Example: Create a bifold wallet shell with an outer rectangle, a center fold, one curved card slot, and a small brand mark.')}
          />
        </label>
      </div>

      <div className="window-section">
        <h3>{t('Live agent')}</h3>
        <p className="hint">
          {agentStatus.mode === 'checking'
            ? t('Checking local agent server...')
            : agentStatus.available
              ? fillText(t('Connected: {agent}'), { agent: agentName(agentStatus) })
              : t(agentStatus.message ?? 'Start with npm run agent to enable live generation.')}
        </p>
        {agentLog.length > 0 && (
          <ol className="ai-builder-log" aria-label={t('Native agent progress')}>
            {agentLog.map((entry, index) => (
              <li key={`${entry}-${index}`}>{entry}</li>
            ))}
          </ol>
        )}
        <div className="button-row">
          <button type="button" onClick={handleRunNativeAgent} disabled={agentRunning || !agentStatus.available}>{t('Run live')}</button>
          <button type="button" onClick={handleStopNativeAgent} disabled={!agentRunning}>{t('Stop')}</button>
        </div>
      </div>

      <div className="window-columns">
        <div className="window-section">
          <h3>{t('Prompt preview')}</h3>
          <label className="field-stack" htmlFor="ai-builder-prompt-preview">
            <span>{t('Generated prompt')}</span>
            <textarea id="ai-builder-prompt-preview" className="ai-builder-code" value={promptPreview} readOnly />
          </label>
          <div className="button-row">
            <button type="button" onClick={handleCopyPrompt}>{t('Copy prompt')}</button>
            <button type="button" onClick={handleResetHistory} disabled={savedDocumentCount === 0}>{t('Reset context')}</button>
          </div>
        </div>

        <div className="window-section">
          <h3>{t('Paste JSON')}</h3>
          <label className="field-stack" htmlFor="ai-builder-json-input">
            <span>{t('AI output JSON')}</span>
            <textarea
              id="ai-builder-json-input"
              className="ai-builder-code"
              value={rawJson}
              onChange={(event) => {
                setRawJson(event.target.value)
                rawJsonRef.current = event.target.value
                setValidationState(null)
              }}
              placeholder='{"schema_version":1,"document_name":"example_pattern","units":"mm","layers":[],"entities":[]}'
            />
          </label>
          <div className="button-row">
            <button type="button" onClick={handleValidate} disabled={rawJson.trim().length === 0}>{t('Validate')}</button>
          </div>
        </div>
      </div>

      <div className="window-section">
        <h3>{t('Validation summary')}</h3>
        {!validationState && (
          <p className="hint">
            {t('No validation run yet. Validate pasted JSON to see strict schema errors or compile counts.')}
          </p>
        )}

        {validationState?.kind === 'invalid' && (
          <div className="window-notice is-problem">
            <ul>
              {validationState.errors.map((error, index) => (
                <li key={`${error.path}-${index}`}>
                  <strong>{error.path}</strong>: {error.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {valid && <dl className="fact-list">{facts.map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}</dl>}

        {valid && valid.compileResult.preflight.length > 0 && (
          <div className="window-notice is-problem">
            <ul>
              {valid.compileResult.preflight.slice(0, 8).map((issue, index) => (
                <li key={`${issue.code}-${index}`}>
                  <strong>{t(issue.severity === 'error' ? 'Error' : 'Warning')} {issue.code}</strong>: {issue.message}
                  {issue.ref ? ` ${issue.ref}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}

        {valid && valid.compileResult.refs.length > 0 && (
          <p className="hint">
            {fillText(t('Refs: {names}'), { names: valid.compileResult.refs.slice(0, 6).map((entry) => entry.ref).join(', ') })}
            {valid.compileResult.refs.length > 6 ? ' ...' : ''}
          </p>
        )}
      </div>
    </ModalWindow>
  )
}
