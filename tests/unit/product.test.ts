import { describe, expect, it } from 'vitest'
import { formatPrice, product, storyScenes } from '~/content/product'

describe('product', () => {
  it('has a name of 5 to 9 letters, the range the giant word is designed for', () => {
    expect(product.name).toMatch(/^\p{L}{5,9}$/u)
  })

  it('opens the story with its own name', () => {
    expect(storyScenes[0]?.word).toBe(product.name)
  })

  it.each([[30, '€68'], [50, '€94'], [100, '€138']] as const)('%i ml costs %s', (size, price) => {
    expect(formatPrice(size)).toBe(price)
  })
})
