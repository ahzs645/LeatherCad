/**
 * Samples rebuilt from the measurements of published leather patterns.
 *
 * Each was drawn through the editor itself, as an acceptance test of it, and
 * saved with Save; the documents hold what the tools made, holes included.
 * Sources, terms, what was measured and what was chosen here are in
 * `docs/PATTERN_ACCEPTANCE.md`. They go through the same validation as Open.
 */

import cardHolder from '../../../../docs/fixtures/published-patterns/five-pocket-card-holder.doc.json?raw'
import knifeSheath from '../../../../docs/fixtures/published-patterns/knife-slip-sheath.doc.json?raw'
import passportWallet from '../../../../docs/fixtures/published-patterns/passport-wallet.doc.json?raw'
import pencilCase from '../../../../docs/fixtures/published-patterns/round-pencil-case.doc.json?raw'
import watchStrap from '../../../../docs/fixtures/published-patterns/watch-strap.doc.json?raw'
import { parseImportedJsonDocument } from '../editor-json-import'

const sample = (id: string, label: string, raw: string) => ({ id, label, doc: parseImportedJsonDocument(raw).doc })

export const PUBLISHED_PATTERN_PRESETS = [
  sample('five-pocket-card-holder', 'Five-Pocket Card Holder', cardHolder),
  sample('passport-wallet', 'Passport Wallet', passportWallet),
  sample('round-pencil-case', 'Round Pencil Case', pencilCase),
  sample('watch-strap', 'Watch Strap', watchStrap),
  sample('knife-slip-sheath', 'Knife Slip Sheath', knifeSheath),
]
