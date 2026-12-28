import type { Size } from '~/content/product'
import { prices, sizes } from '~/content/product'
import { clamp } from '~/engine/math'

/** How many bottles of each size are in the bag. */
export type BagItems = Record<Size, number>

export const MAX_QUANTITY = 9

export function emptyBag(): BagItems {
  return { 30: 0, 50: 0, 100: 0 }
}

export function countBottles(items: BagItems): number {
  return sizes.reduce((sum, size) => sum + items[size], 0)
}

export function bagTotal(items: BagItems): number {
  return sizes.reduce((sum, size) => sum + items[size] * prices[size], 0)
}

export function limitQuantity(quantity: number): number {
  return clamp(Math.floor(quantity) || 0, 0, MAX_QUANTITY)
}

/** Reads a saved bag. Anyone can edit the browser storage, so nothing in it is trusted. */
export function parseBag(saved: string | null): BagItems {
  const items = emptyBag()
  try {
    const data: unknown = JSON.parse(saved ?? '{}')
    if (typeof data !== 'object' || data === null) return items
    for (const size of sizes) items[size] = limitQuantity(Number((data as Record<string, unknown>)[size]))
  }
  catch {
    // Not JSON: start with an empty bag.
  }
  return items
}
