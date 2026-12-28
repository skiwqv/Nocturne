import { expect, test } from '@playwright/test'
import { product, storyScenes } from '../../app/content/product'
import { disableWebGL, watchConsole } from './helpers'

test.beforeEach(async ({ page }) => {
  await disableWebGL(page)
})

test('without WebGL the page is readable and the shop works', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/')

  await expect(page).toHaveTitle(product.name)
  await expect(page.locator('canvas')).toHaveCount(0)
  for (const scene of storyScenes) {
    await expect(page.getByRole('heading', { name: scene.word, exact: true })).toBeVisible()
    await expect(page.getByText(scene.text)).toBeVisible()
  }

  await page.getByRole('radio', { name: '100 ml', exact: true }).check()
  await page.getByRole('button', { name: 'Add to bag' }).click()
  await expect(page.getByTestId('price')).toHaveText('€138')
  await expect(page.getByTestId('bag-count')).toHaveText('1')
  expect(problems).toEqual([])
})
