import type { CuttingList } from './cutting-list'
import { leatherNeeded } from './leather-needed'
import { safeLocalStorageGet, safeLocalStorageSet } from './safe-storage'

/** What materials cost, as the user last typed it. Kept in this browser, not in the drawing. */
export type MaterialPrices = {
  currency: string
  /** Leather that ends up as offcuts, on top of the area of the pieces. */
  wastePercent: number
  /** For a square decimetre of each material. */
  leather: Record<string, number>
  threadPerM: number | null
  /** For one of each. */
  fittings: Record<string, number>
}

const KEY = 'leathercad.material-prices.v1'
export const NO_PRICES: MaterialPrices = { currency: '$', wastePercent: 25, leather: {}, threadPerM: null, fittings: {} }

const isPrice = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const pricesIn = (value: unknown) => Object.fromEntries(Object.entries(value && typeof value === 'object' ? value : {}).filter((entry): entry is [string, number] => isPrice(entry[1])))

export function loadPrices(): MaterialPrices {
  try {
    const kept = JSON.parse(safeLocalStorageGet(KEY) ?? '{}') as Record<string, unknown> | null
    return {
      currency: typeof kept?.currency === 'string' ? kept.currency.slice(0, 4) : NO_PRICES.currency,
      wastePercent: isPrice(kept?.wastePercent) ? Math.min(kept.wastePercent, 300) : NO_PRICES.wastePercent,
      leather: pricesIn(kept?.leather), threadPerM: isPrice(kept?.threadPerM) ? kept.threadPerM : null, fittings: pricesIn(kept?.fittings),
    }
  } catch {
    return NO_PRICES
  }
}

export const savePrices = (prices: MaterialPrices) => safeLocalStorageSet(KEY, JSON.stringify(prices))

export type CostLine = { kind: 'leather' | 'thread' | 'fitting'; label: string; /** dm² of leather, m of thread, or how many. */ amount: number; each: number | null; cost: number | null; /** Fabric, priced by its area as leather is. */ cloth?: CuttingList['cloths'][number] }

/** What the materials cost. A line without a price has none, and is not in the total. */
export function costsOf(list: CuttingList, prices: MaterialPrices): { lines: CostLine[]; total: number; isComplete: boolean } {
  const line = (kind: CostLine['kind'], label: string, amount: number, each: number | null | undefined): CostLine => ({ kind, label, amount, each: each ?? null, cost: each == null ? null : amount * each })
  const lines = [
    ...list.leather.map(({ material, areaMm2 }) => line('leather', material, leatherNeeded(list, material, areaMm2, prices.wastePercent) / 1e4, prices.leather[material])),
    ...list.cloths.map((cloth) => ({ ...line('leather', cloth.label, (cloth.areaMm2 / 1e4) * (1 + prices.wastePercent / 100), prices.leather[cloth.label]), cloth })),
    ...(list.threadMm > 0 ? [line('thread', 'Thread', list.threadMm / 1000, prices.threadPerM)] : []),
    ...list.fittings.map(({ key, label, count }) => line('fitting', label, count, prices.fittings[key])),
  ]
  return { lines, total: lines.reduce((sum, { cost }) => sum + (cost ?? 0), 0), isComplete: lines.every(({ cost }) => cost !== null) }
}
