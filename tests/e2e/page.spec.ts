import { expect, test } from '@playwright/test'
import { product } from '../../app/content/product'

test('the page opens without console errors', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })

  await page.goto('/', { waitUntil: 'networkidle' })

  await expect(page).toHaveTitle(product.name)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name)
  expect(problems).toEqual([])
})
