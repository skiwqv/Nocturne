import { expect, test } from '@playwright/test'
import { product, storyScenes } from '../../app/content/product'
import { disableWebGL, watchConsole } from './helpers'

test('without WebGL the page is readable and the shop works', async ({ page }) => {
  await disableWebGL(page)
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

test('the words are readable even if the scripts do not load', async ({ page }) => {
  await page.route('**/_nuxt/*.js', route => route.abort())
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveClass(/smoke/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('position', 'static')
  await expect(page.locator('#leather .panel')).toHaveCSS('opacity', '1')
})
