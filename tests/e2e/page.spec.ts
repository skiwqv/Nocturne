import { expect, test } from '@playwright/test'
import { product } from '../../app/content/product'
import { watchConsole } from './helpers'

test('the page opens without console errors', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/', { waitUntil: 'load' })

  await expect(page).toHaveTitle(product.name)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name)
  await page.waitForTimeout(1000) // long enough for late warnings
  expect(problems).toEqual([])
})

test('choosing a size changes the price', async ({ page }) => {
  await page.goto('/#buy')
  const price = page.getByTestId('price')
  await expect(price).toHaveText('€94')
  await page.getByRole('radio', { name: '30 ml', exact: true }).check()
  await expect(price).toHaveText('€68')
  await page.getByRole('radio', { name: '100 ml', exact: true }).check()
  await expect(price).toHaveText('€138')
})

test('the bag counts, reports and survives a reload', async ({ page }) => {
  await page.goto('/#buy')
  const count = page.getByTestId('bag-count')

  await page.getByRole('button', { name: 'Add to bag' }).click()
  await expect(count).toHaveText('1')
  await expect(page.locator('#buy').getByRole('status')).toHaveText('50 ml is in your bag (1 in total).')
  await page.getByRole('button', { name: 'Add another' }).click()
  await expect(count).toHaveText('2')
  await expect(page.locator('#buy').getByRole('status')).toHaveText('50 ml is in your bag (2 in total).')

  await page.getByRole('radio', { name: '30 ml', exact: true }).check()
  await expect(page.getByRole('button', { name: 'Add to bag' })).toBeVisible()
  await expect(page.getByText(product.disclaimer)).toBeVisible()

  await page.reload()
  await expect(count).toHaveText('2')
})

test('header links lead to their scenes', async ({ page, isMobile }) => {
  await page.goto('/')
  const clock = page.locator('header [aria-hidden]')
  await expect(clock).toHaveText('21:00')

  await page.getByRole('link', { name: 'Shop' }).click()
  await expect(clock).toHaveText('08:00')
  if (!isMobile) {
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(clock).toHaveText('21:10')
  }
  await page.getByRole('link', { name: product.name }).click()
  await expect(clock).toHaveText('21:00')
})

test('the form works from the keyboard and focus is visible', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Bag/ }).focus()

  await page.keyboard.press('Tab')
  const chosen = page.getByRole('radio', { name: '50 ml' })
  await expect(chosen).toBeFocused()
  await expect(chosen.locator('+ span')).toHaveCSS('outline-style', 'solid')
  await expect(page.locator('#buy .panel')).toHaveCSS('opacity', '1')

  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('price')).toHaveText('€138')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('bag-count')).toHaveText('1')
})

for (const width of [360, 390, 768, 1280, 1920]) {
  test(`no sideways scroll at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'one browser is enough')
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
  })
}
