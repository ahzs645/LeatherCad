/** Things people carry, at their real size. Sizes are the issuers' own; thicknesses are of used ones. */

export type PocketItem = {
  id: string
  label: string
  group: 'cards' | 'us' | 'canada' | 'euro' | 'uk' | 'japan' | 'other'
  longMm: number
  shortMm: number
  thicknessMm: number
  /** Paper folds in half and goes over a crease. */
  soft?: boolean
  round?: boolean
  color: string
}

const NOTE_MM = 0.15

const note = (group: PocketItem['group'], id: string, label: string, longMm: number, shortMm: number, color: string): PocketItem =>
  ({ id, label, group, longMm, shortMm, thicknessMm: NOTE_MM, soft: true, color })
const coin = (group: PocketItem['group'], id: string, label: string, acrossMm: number, thicknessMm: number, color = '#b9bcc2'): PocketItem =>
  ({ id, label, group, longMm: acrossMm, shortMm: acrossMm, thicknessMm, round: true, color })
const card = (id: string, label: string, longMm: number, shortMm: number, thicknessMm: number, color: string): PocketItem =>
  ({ id, label, group: 'cards', longMm, shortMm, thicknessMm, color })

export const POCKET_ITEMS: readonly PocketItem[] = [
  // ISO/IEC 7810 ID-1.
  card('card', 'Bank card', 85.6, 53.98, 0.76, '#3d6fa8'),
  card('business-card-us', 'Business card, US', 88.9, 50.8, 0.35, '#e9e4d8'),
  card('business-card-eu', 'Business card, Europe', 85, 55, 0.35, '#e9e4d8'),
  card('business-card-jp', 'Business card, Japan', 91, 55, 0.35, '#e9e4d8'),
  note('us', 'usd', 'US bill', 156, 66.3, '#8ba37e'),
  coin('us', 'us-quarter', 'Quarter', 24.26, 1.75),
  coin('us', 'us-dime', 'Dime', 17.91, 1.35),
  note('canada', 'cad', 'Canadian bill', 152.4, 69.85, '#5f86b0'),
  coin('canada', 'cad-1', '$1 coin', 26.5, 1.95, '#c9a551'),
  coin('canada', 'cad-2', '$2 coin', 28, 1.8),
  note('euro', 'eur-5', '€5', 120, 62, '#9aa7a5'),
  note('euro', 'eur-10', '€10', 127, 67, '#c08a86'),
  note('euro', 'eur-20', '€20', 133, 72, '#7f9fc4'),
  note('euro', 'eur-50', '€50', 140, 77, '#d1a06a'),
  note('euro', 'eur-100', '€100', 147, 77, '#93ad83'),
  note('euro', 'eur-200', '€200', 153, 77, '#cfb75f'),
  coin('euro', 'eur-coin-1', '€1 coin', 23.25, 2.33),
  coin('euro', 'eur-coin-2', '€2 coin', 25.75, 2.2),
  note('uk', 'gbp-5', '£5', 125, 65, '#7fb0b3'),
  note('uk', 'gbp-10', '£10', 132, 69, '#cf9558'),
  note('uk', 'gbp-20', '£20', 139, 73, '#a08cc0'),
  note('uk', 'gbp-50', '£50', 146, 77, '#c57f7f'),
  coin('uk', 'gbp-coin-1', '£1 coin', 23.43, 2.8, '#c9a551'),
  coin('uk', 'gbp-coin-2', '£2 coin', 28.4, 2.5),
  note('japan', 'jpy-1000', '¥1,000', 150, 76, '#7f95bd'),
  note('japan', 'jpy-5000', '¥5,000', 156, 76, '#a786b5'),
  note('japan', 'jpy-10000', '¥10,000', 160, 76, '#b59a77'),
  coin('japan', 'jpy-coin-100', '¥100 coin', 22.6, 1.7),
  coin('japan', 'jpy-coin-500', '¥500 coin', 26.5, 1.81, '#c9a551'),
  { id: 'passport', label: 'Passport', group: 'other', longMm: 125, shortMm: 88, thicknessMm: 3, color: '#4b2f3f' },
  { id: 'phone', label: 'Phone, 6.1 inch', group: 'other', longMm: 147.6, shortMm: 71.6, thicknessMm: 8, color: '#2c2f36' },
]

export const pocketItem = (id: string) => POCKET_ITEMS.find((item) => item.id === id)

export const MONEY_GROUPS = [
  { id: 'us', label: 'US' }, { id: 'canada', label: 'Canada' }, { id: 'euro', label: 'Euro' }, { id: 'uk', label: 'UK' }, { id: 'japan', label: 'Japan' },
] as const
export type MoneyGroup = (typeof MONEY_GROUPS)[number]['id']
