import type { WalletDesign } from '../wallet-reference/spec'

/**
 * The patterns everyone finds in the pattern library. Only what a list needs is here; the
 * drawings themselves are read when one is looked at (`pattern-library-docs.ts`).
 *
 * To add one: save it from the app into `docs/fixtures/pattern-library/`, name the file in
 * `pattern-library-docs.ts`, add it below, and run `node scripts/pattern-library-pictures.mjs <id>`
 * for its picture. Only put in what may be passed on: see `docs/PATTERN_LIBRARY.md`.
 */

export const PATTERN_KINDS = [
  { id: 'wallet', name: 'Wallets' },
  { id: 'cards', name: 'Card holders' },
  { id: 'bag', name: 'Bags and pouches' },
  { id: 'case', name: 'Cases and cups' },
  { id: 'other', name: 'Straps and sheaths' },
] as const
export type PatternKind = (typeof PATTERN_KINDS)[number]['id']

/** Where the measurements came from, when they are not our own. */
export type PatternCredit = { title: string; author: string; url: string; terms: string }
export type LibraryPattern = { id: string; name: string; kind: PatternKind; about: string; credit?: PatternCredit; walletDesign?: WalletDesign }

const BY_NC_SA = 'CC BY-NC-SA 4.0'

export const LIBRARY_PATTERNS: readonly LibraryPattern[] = [
  { id: 'trifold-middle-pocket', name: 'Trifold wallet with a middle pocket', kind: 'wallet', about: 'Lined, for bills, cards and coins. The coin pouch folds out and has a small pocket between its sides. A hidden snap keeps it shut.' },
  { id: 'trifold-hidden-snap', name: 'Trifold wallet with a hidden snap', kind: 'wallet', about: 'Bills behind a divider, a coin pocket and a card pocket. The snap is under the leather, so no metal shows outside.' },
  { id: 'trifold-magnets', name: 'Trifold wallet with magnets', kind: 'wallet', about: 'The same wallet, closed by magnets and stiffened by a metal plate. Both lie between two layers of leather.' },
  {
    id: 'mini-trifold', name: 'Mini trifold wallet', kind: 'wallet', walletDesign: 'trifold',
    about: 'A 102 × 75 mm prototype with a separate pouch lid, a lower card pocket and a transit slot on the back.',
    credit: { title: 'Mini trifold', author: 'WhiteStitch', url: 'https://www.idus.com/v2/product/4f83abe5-24e0-46e4-96d4-a4a6b4069eb7', terms: 'Independent study from published dimensions' },
  },
  {
    id: 'stra-mini', name: 'Stra mini book trifold', kind: 'wallet', walletDesign: 'book',
    about: 'A 95 × 80 mm prototype in two leathers. The coin box turns on the spine like a notebook page, with a card page and a full-length note pocket behind it.',
    credit: { title: 'Stra mini', author: 'LeatherWorks TANTAN', url: 'https://www.creema-springs.jp/projects/ambico-mini', terms: 'Independent study from published dimensions' },
  },
  { id: 'billfold', name: 'Billfold', kind: 'wallet', about: 'Folds once. Bills behind a lining, and a card slot on each side.' },
  {
    id: 'makesupply-keychain-snap-wallet', name: 'Keychain wallet with a snap', kind: 'wallet', about: 'Read from a published pattern PDF, with its outlines, stitch holes and snaps.',
    credit: { title: 'Keychain Snap Wallet', author: 'Makesupply', url: 'https://makesupply-leather.com', terms: 'free for personal use' },
  },
  {
    id: 'passport-wallet', name: 'Passport wallet', kind: 'wallet', about: 'A cover for a passport with card slots of three widths.',
    credit: { title: 'Make a Leather Passport Wallet', author: 'Crd119', url: 'https://www.instructables.com/Make-a-Leather-Passport-Wallet/', terms: BY_NC_SA },
  },
  {
    id: 'five-pocket-card-holder', name: 'Card holder with five pockets', kind: 'cards', about: 'Two panels with T-shaped pockets that lie over each other.',
    credit: { title: '5 Pocket Leather Card Holder', author: 'jerome94', url: 'https://www.instructables.com/A-5-Pocket-Leather-Card-Holder/', terms: 'CC0' },
  },
  { id: 'card-case', name: 'Card case', kind: 'cards', about: 'Two panels sewn together along the edge.' },
  { id: 'boxed-pouch', name: 'Boxed pouch', kind: 'bag', about: 'A front and a back with one long strip round between them.' },
  { id: 'tote-bag', name: 'Tote bag', kind: 'bag', about: 'A front, a back, a base between them and two handles.' },
  {
    id: 'round-pencil-case', name: 'Round pencil case', kind: 'case', about: 'A tube with round ends, held by straps.',
    credit: { title: 'Leather Pencil Case', author: 'Daniel Stabile', url: 'https://www.instructables.com/Leather-Pencil-Case/', terms: BY_NC_SA },
  },
  { id: 'dice-cup', name: 'Dice cup', kind: 'case', about: 'A round wall sewn onto a round base.' },
  {
    id: 'watch-strap', name: 'Watch strap', kind: 'other', about: 'Two lined halves, 20 mm at the watch and 16 mm at the buckle, with a keeper.',
    credit: { title: 'Handcrafting a Leather Watch Strap', author: 'Panthera_', url: 'https://www.instructables.com/The-Art-of-Luxury-Leathercraft-Handcrafting-a-Leat-2/', terms: BY_NC_SA },
  },
  {
    id: 'knife-slip-sheath', name: 'Knife sheath', kind: 'other', about: 'Two panels with a welt between them, for a kitchen knife with a 200 mm blade.',
    credit: { title: 'Simple slip sheath for a chef knife', author: 'bjorn3', url: 'https://www.instructables.com/Easy-to-Make-Simple-slip-Sheath-for-a-Chef-Knife-i/', terms: BY_NC_SA },
  },
]

export const pictureOf = (id: string) => `${import.meta.env.BASE_URL}patterns/${id}.webp`

const plain = (text: string) => text.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
/** Whether every word looked for is somewhere in what is said about a pattern. */
export const isFound = (said: readonly string[], looked: string) => {
  const all = plain(said.join(' '))
  return plain(looked).split(/\s+/).every((word) => all.includes(word))
}
