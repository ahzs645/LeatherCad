import { readFileSync } from 'node:fs'
import type { FaceName } from '../features/editor/documents/typeface'

const FILES: Record<FaceName, string> = { regular: 'SourceSans3-Regular', bold: 'SourceSans3-SemiBold', japanese: 'NotoSansJP-Regular' }

/** The fonts of documents from their files, with a note of which were asked for. */
export function facesFromDisk() {
  const asked: FaceName[] = []
  const load = async (name: FaceName) => {
    asked.push(name)
    return new Uint8Array(readFileSync(`src/assets/fonts/${FILES[name]}.ttf`))
  }
  return { asked, load }
}
