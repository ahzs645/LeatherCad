import type { DocFile } from '../cad/cad-types'
import { studies } from './evidence'
import { buildWalletPattern } from './pattern'
import { validateWalletSpec } from './recipe'
import type { WalletSpec } from './spec'

/** Browser and CLI call the same builder. Private media and filenames stay out of the CAD drawing. */
export function walletDocument(input: WalletSpec): DocFile {
  const spec = validateWalletSpec(input)
  const doc = buildWalletPattern(spec)
  const study = studies[spec.design]
  return {
    ...doc,
    projectMemo: [
      doc.projectMemo,
      'Reference · ' + study.maker + ' · ' + study.source,
      'Independent reconstruction. Dimensions are targets for a prototype.',
    ].join('\n'),
  }
}

export function walletFileStem(spec: WalletSpec) {
  return 'wallet-' + spec.design + '-' + spec.hand + '-' + spec.widthMm + 'x' + spec.heightMm
}
