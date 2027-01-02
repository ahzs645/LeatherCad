/** All input dimensions are in millimetres. Width and height target the closed outside. */
export type WalletDesign = 'trifold' | 'book'
export const walletRanges = {
  widthMm: { min: 92, max: 145, step: 0.1 },
  heightMm: { min: 68, max: 108, step: 0.1 },
  thicknessMm: { min: 0.5, max: 2, step: 0.05 },
  stitchPitchMm: { min: 2.5, max: 5, step: 0.05 },
  seamInsetMm: { min: 2, max: 4, step: 0.05 },
  radiusMm: { min: 4, max: 20, step: 0.1 },
  gussetMm: { min: 3, max: 16, step: 0.1 },
  snapDiameterMm: { min: 7, max: 14, step: 0.1 },
  foldAllowanceMm: { min: 0, max: 6, step: 0.1 },
} as const

export type WalletDimension = keyof typeof walletRanges
export const walletDimensions = Object.keys(walletRanges) as WalletDimension[]
export const walletLabels: Record<WalletDimension, string> = {
  widthMm: 'Closed width',
  heightMm: 'Closed height',
  thicknessMm: 'Leather thickness',
  stitchPitchMm: 'Stitch pitch',
  seamInsetMm: 'Stitch inset',
  radiusMm: 'Flap radius',
  gussetMm: 'Gusset depth',
  snapDiameterMm: 'Snap diameter',
  foldAllowanceMm: 'Extra at each fold',
}

export type WalletSpec = Record<WalletDimension, number> & {
  design: WalletDesign
  hand: 'right' | 'left'
  leatherColor: string
  /** The second leather, on the lining and the pieces cut with it. */
  liningColor: string
  threadColor: string
  metal: WalletMetal
}

export type WalletMetal = 'nickel' | 'brass'

export type WalletMeasurement = {
  field: WalletDimension
  valueMm: number
  source: string
  timeSec?: number
  method: 'scale' | 'plane'
  knownMm: number
  knownHeightMm?: number
  /** Source-normalised calibration points followed by the measured segment. */
  marks?: { x: number; y: number }[]
  sensitivityMm?: number
  intervals?: number
}

export function walletDefaults(design: WalletDesign): WalletSpec {
  const common = { design, hand: 'right', stitchPitchMm: 3, seamInsetMm: 2.5, snapDiameterMm: 9 } as const
  return design === 'trifold'
    ? { ...common, widthMm: 102, heightMm: 75, thicknessMm: 0.5, radiusMm: 12, gussetMm: 3,
        foldAllowanceMm: 0.5, leatherColor: '#49232a', liningColor: '#49232a', threadColor: '#9a6962', metal: 'nickel' }
    : { ...common, widthMm: 95, heightMm: 80, thicknessMm: 1, radiusMm: 9, gussetMm: 7,
        foldAllowanceMm: 1, leatherColor: '#e0921f', liningColor: '#2c3a33', threadColor: '#e3b04e', metal: 'brass' }
}
