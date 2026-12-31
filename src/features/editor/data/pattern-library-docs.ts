import type { DocFile } from '../cad/cad-types'
import { parseImportedJsonDocument } from '../editor-json-import'

type Raw = Promise<{ default: string }>
/** Drawings kept as a file each, so that one is read only when it is wanted. */
const FILES: Record<string, () => Raw> = {
  billfold: () => import('../../../../docs/fixtures/billfold.doc.json?raw'),
  'trifold-middle-pocket': () => import('../../../../docs/fixtures/pattern-library/trifold-middle-pocket.doc.json?raw'),
  'trifold-hidden-snap': () => import('../../../../docs/fixtures/pattern-library/trifold-hidden-snap.doc.json?raw'),
  'trifold-magnets': () => import('../../../../docs/fixtures/pattern-library/trifold-magnets.doc.json?raw'),
}

/** A drawing of the library, checked like any file that is opened. Null when there is none of that name. */
export async function readLibraryPattern(id: string): Promise<DocFile | null> {
  if (Object.hasOwn(FILES, id)) return parseImportedJsonDocument((await FILES[id]()).default).doc
  const { PRESET_DOCS } = await import('./sample-doc')
  return PRESET_DOCS.find((entry) => entry.id === id)?.doc ?? null
}
