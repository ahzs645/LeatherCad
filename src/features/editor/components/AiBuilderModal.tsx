import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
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
        errors: [{ path: '$', message: 'paste AI Builder JSON before validating' }],
      })
      onSetStatus('Paste AI Builder JSON before validating')
      return false
    }

    const parseResult = parseAiBuilderDocument(nextRawJson)
    if (!parseResult.ok) {
      setValidationState({
        kind: 'invalid',
        errors: parseResult.errors,
      })
      onSetStatus(`AI Builder validation failed with ${parseResult.errors.length} error${parseResult.errors.length === 1 ? '' : 's'}`)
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
    if (options.preview) {
      onLoadDocument(compileResult.doc, parseResult.document.document_name)
      onSetStatus(
        `Live AI preview loaded (${compileResult.summary.shapeCount} shapes, ${compileResult.summary.patternPieceCount} pieces, ${compileResult.summary.stitchHoleCount} stitch holes, ${compileResult.summary.preflightErrorCount} preflight errors)`,
      )
    } else {
      onSetStatus(
        `AI Builder JSON is valid (${compileResult.summary.shapeCount} shapes, ${compileResult.summary.patternPieceCount} pieces, ${compileResult.summary.stitchHoleCount} stitch holes, ${compileResult.summary.preflightErrorCount} preflight errors)`,
      )
    }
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
        appendAgentLog(`Started ${event.mode}${event.model ? ` (${event.model})` : ''}`)
        onSetStatus('Native AI agent started')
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
        appendAgentLog(`${valid ? 'Loaded' : 'Rejected'} snapshot ${event.stage}${event.final ? ' final' : ''}`)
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
          appendAgentLog(
            `Completed with ${issues.length} preflight error${issues.length === 1 ? '' : 's'};`
              + ` repair pass ${repairsSpentRef.current} of ${MAX_REPAIR_PASSES}`,
          )
          onSetStatus(`Native AI agent repairing ${issues.length} preflight error${issues.length === 1 ? '' : 's'}`)
          startTurn(runningRequestRef.current, {
            currentJson: rawJsonRef.current.trim().length > 0 ? rawJsonRef.current.trim() : undefined,
            preflightIssues: issues,
          })
          break
        }
        appendAgentLog(
          issues.length > 0
            ? `Completed with ${issues.length} preflight error${issues.length === 1 ? '' : 's'} left after ${repairsSpentRef.current} repair pass${repairsSpentRef.current === 1 ? '' : 'es'}`
            : 'Completed',
        )
        onSetStatus('Native AI agent completed')
        break
      }
      case 'turn.failed':
        setAgentRunning(false)
        appendAgentLog(`Failed: ${event.message}`)
        onSetStatus(`Native AI agent failed: ${event.message}`)
        break
    }
  }

  const startTurn = (agentRequest: string, options: { currentJson?: string; preflightIssues?: string[] } = {}) => {
    runningRequestRef.current = agentRequest
    // A turn that produces no snapshot at all must not be judged on the last
    // turn's findings, or a failed repair would loop against stale errors.
    lastIssuesRef.current = []
    setAgentRunning(true)
    appendAgentLog('Connecting to native agent')
    agentControllerRef.current = startAiAgentTurn({
      request: agentRequest,
      currentJson: options.currentJson,
      preflightIssues: options.preflightIssues,
      onEvent: handleAgentEvent,
      onError: (message) => {
        setAgentRunning(false)
        appendAgentLog(`Error: ${message}`)
        onSetStatus(message)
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
    appendAgentLog('Stopped')
    onSetStatus('Native AI agent stopped')
  }

  const handleCopyPrompt = async () => {
    try {
      await copyTextToClipboard(promptPreview)
      onSetStatus('AI Builder prompt copied')
    } catch (error) {
      onSetStatus(`Could not copy AI Builder prompt: ${error instanceof Error ? error.message : 'unknown error'}`)
    }
  }

  const handleValidate = () => {
    validateAiBuilderJson(rawJson, { remember: true })
  }

  const handleResetHistory = () => {
    setHistory(EMPTY_AI_BUILDER_HISTORY)
    setLastHistoryRawJson('')
    onSetStatus('AI Builder refinement context reset')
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
    ['Document', valid.documentName],
    ['Layers', summary.layerCount],
    ['Entities', summary.entityCount],
    ['Shapes', summary.shapeCount],
    ['Fold lines', summary.foldCount],
    ['Stitch holes', summary.stitchHoleCount],
    ['Pieces', summary.patternPieceCount],
    ['Seams', summary.seamConnectionCount],
    ['Hardware', summary.hardwareMarkerCount],
    ['Refs', valid.compileResult.refs.length],
    ['Preflight errors / warnings', `${summary.preflightErrorCount} / ${summary.preflightWarningCount}`],
  ] : []

  return (
    <ModalWindow
      title="AI builder" size="l" onClose={onClose} initialFocusRef={requestRef}
      subtitle={savedDocumentCount > 0 ? `${savedDocumentCount} saved refinement turn${savedDocumentCount === 1 ? '' : 's'}` : 'Prompt out, JSON in'}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" onClick={handleInsertDocument} disabled={!valid}>Insert into current</button>
        <button type="button" className="button-primary" onClick={handleLoadDocument} disabled={!valid}>Load as document</button>
      </>}
    >
      <div className="window-section">
        <h3>Request</h3>
        <p className="hint">
          Describe the pattern, copy the generated prompt into any AI service, then paste the returned JSON here for strict validation and import.
        </p>
        <label className="field-stack" htmlFor="ai-builder-request">
          <span>Pattern description</span>
          <textarea
            ref={requestRef}
            id="ai-builder-request"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder="Example: Create a bifold wallet shell with an outer rectangle, a center fold, one curved card slot, and a small brand mark."
          />
        </label>
      </div>

      <div className="window-section">
        <h3>Live agent</h3>
        <p className="hint">
          {agentStatus.mode === 'checking'
            ? 'Checking local agent server...'
            : agentStatus.available
              ? `Connected: ${agentStatus.mode}${agentStatus.model ? ` (${agentStatus.model})` : ''}`
              : agentStatus.message ?? 'Start with npm run agent to enable live generation.'}
        </p>
        {agentLog.length > 0 && (
          <ol className="ai-builder-log" aria-label="Native agent progress">
            {agentLog.map((entry, index) => (
              <li key={`${entry}-${index}`}>{entry}</li>
            ))}
          </ol>
        )}
        <div className="button-row">
          <button type="button" onClick={handleRunNativeAgent} disabled={agentRunning || !agentStatus.available}>Run live</button>
          <button type="button" onClick={handleStopNativeAgent} disabled={!agentRunning}>Stop</button>
        </div>
      </div>

      <div className="window-columns">
        <div className="window-section">
          <h3>Prompt preview</h3>
          <label className="field-stack" htmlFor="ai-builder-prompt-preview">
            <span>Generated prompt</span>
            <textarea id="ai-builder-prompt-preview" className="ai-builder-code" value={promptPreview} readOnly />
          </label>
          <div className="button-row">
            <button type="button" onClick={handleCopyPrompt}>Copy prompt</button>
            <button type="button" onClick={handleResetHistory} disabled={savedDocumentCount === 0}>Reset context</button>
          </div>
        </div>

        <div className="window-section">
          <h3>Paste JSON</h3>
          <label className="field-stack" htmlFor="ai-builder-json-input">
            <span>AI output JSON</span>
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
            <button type="button" onClick={handleValidate} disabled={rawJson.trim().length === 0}>Validate</button>
          </div>
        </div>
      </div>

      <div className="window-section">
        <h3>Validation summary</h3>
        {!validationState && (
          <p className="hint">
            No validation run yet. Validate pasted JSON to see strict schema errors or compile counts.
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
                  <strong>{issue.severity === 'error' ? 'Error' : 'Warning'} {issue.code}</strong>: {issue.message}
                  {issue.ref ? ` ${issue.ref}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}

        {valid && valid.compileResult.refs.length > 0 && (
          <p className="hint">
            Refs: {valid.compileResult.refs.slice(0, 6).map((entry) => entry.ref).join(', ')}
            {valid.compileResult.refs.length > 6 ? ' ...' : ''}
          </p>
        )}
      </div>
    </ModalWindow>
  )
}
