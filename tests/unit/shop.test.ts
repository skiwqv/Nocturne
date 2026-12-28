import { describe, expect, it } from 'vitest'
import { bagTotal, countBottles, emptyBag, limitQuantity, parseBag } from '~/utils/bag'
import { checkOrder, emptyOrder } from '~/utils/order'

describe('bag', () => {
  it('counts bottles and money', () => {
    const items = { 30: 1, 50: 0, 100: 2 }
    expect(countBottles(items)).toBe(3)
    expect(bagTotal(items)).toBe(68 + 2 * 138)
  })

  it('keeps quantities between 0 and 9', () => {
    expect([-1, 0, 4.7, 10, Number.NaN].map(limitQuantity)).toEqual([0, 0, 4, 9, 0])
  })

  it('reads a saved bag', () => {
    expect(parseBag('{"50":2}')).toEqual({ 30: 0, 50: 2, 100: 0 })
  })

  it.each([null, '', 'nonsense', 'null', '[]', '{"50":"many","30":-4,"7":3}'])('survives a broken save: %s', (saved) => {
    expect(parseBag(saved)).toEqual(emptyBag())
  })
})

describe('checkOrder', () => {
  const order = { name: 'Ann', email: 'ann@example.com', address: '1 Night Street', city: 'Lisbon', postcode: '1000', country: 'Portugal' }

  it('accepts a complete order', () => {
    expect(checkOrder(order)).toEqual({})
  })

  it('asks for every empty field', () => {
    expect(Object.keys(checkOrder(emptyOrder()))).toHaveLength(6)
    expect(checkOrder({ ...order, city: '   ' })).toEqual({ city: 'Enter your city' })
  })

  it.each(['ann', 'ann@example', 'ann @example.com', '@example.com'])('does not accept "%s" as an email', (email) => {
    expect(checkOrder({ ...order, email }).email).toContain('name@example.com')
  })
})
