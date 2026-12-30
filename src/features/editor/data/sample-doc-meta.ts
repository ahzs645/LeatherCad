export type PresetMeta = {
  id: string
  label: string
}

export const PRESET_META: PresetMeta[] = [
  {
    id: 'wallet',
    label: 'Wallet',
  },
  {
    id: 'compact-clasp-wallet',
    label: 'Compact Clasp Wallet',
  },
  {
    id: 'card-sleeve',
    label: 'Card Sleeve',
  },
  {
    id: 'trifold',
    label: 'Trifold Wallet Prototype',
  },
  {
    id: 'folding-box-net',
    label: 'Open Box Tray Net',
  },
  {
    id: 'card-case',
    label: 'Two-Panel Card Case',
  },
  {
    id: 'boxed-pouch',
    label: 'Boxed Zip Pouch',
  },
  {
    id: 'dice-cup',
    label: 'Round Dice Cup',
  },
  {
    id: 'tote-bag',
    label: 'Tote Bag',
  },
  {
    id: 'five-pocket-card-holder',
    label: 'Five-Pocket Card Holder',
  },
  {
    id: 'passport-wallet',
    label: 'Passport Wallet',
  },
  {
    id: 'round-pencil-case',
    label: 'Round Pencil Case',
  },
  {
    id: 'watch-strap',
    label: 'Watch Strap',
  },
  {
    id: 'knife-slip-sheath',
    label: 'Knife Slip Sheath',
  },
  {
    // Built from a published sheet by `pnpm pattern:pdf`, not drawn in code.
    // See `imported-pattern-presets.ts`.
    id: 'makesupply-keychain-snap-wallet',
    label: 'Keychain Snap Wallet (imported)',
  },
]

export const DEFAULT_PRESET_ID = 'trifold'
