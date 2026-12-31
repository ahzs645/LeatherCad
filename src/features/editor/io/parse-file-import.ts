import { createWorkerClient } from '@atelier/core'
import { importSerializedDocument, type DocumentImportResult } from './document-import'
import type { DxfImportOptions, DxfImportResult } from './io-dxf-import'
import { assertImportTextBudget } from './import-budget'

function abortError() { return new DOMException('Import canceled', 'AbortError') }

/** Each operation owns a disposable worker, so cancellation stops CPU work. */
async function parseInWorker<T>(raw: string, fileName: string, signal: AbortSignal, dxfOptions?: DxfImportOptions): Promise<T> {
  assertImportTextBudget(raw)
  if (signal.aborted) throw abortError()
  if (typeof Worker === 'undefined') {
    // Nonbrowser test/SSR environments. Production browsers use the worker.
    const result = dxfOptions
      ? (await import('./io-dxf-import')).importDxfDocument(raw, dxfOptions)
      : await importSerializedDocument(raw, fileName)
    if (signal.aborted) throw abortError()
    return result as T
  }
  const client = createWorkerClient<T>(
    () => new Worker(new URL('./document-import.worker.ts', import.meta.url), { type: 'module' }),
    'Drawing import worker failed. The current document was not changed.',
  )
  try {
    return await client.request({ raw, fileName, dxfOptions }, { signal })
  } finally {
    client.dispose()
  }
}

export const parseDocumentFile = (raw: string, fileName: string, signal: AbortSignal) => parseInWorker<DocumentImportResult>(raw, fileName, signal)
export const parseDxfFile = (raw: string, fileName: string, options: DxfImportOptions, signal: AbortSignal) => parseInWorker<DxfImportResult>(raw, fileName, signal, options)
