import { describe, expect, it } from 'vitest'
import { product } from '~/content/product'

describe('product name', () => {
  it('has 5 to 9 letters, the range the giant word is designed for', () => {
    expect(product.name).toMatch(/^\p{L}{5,9}$/u)
  })
})
