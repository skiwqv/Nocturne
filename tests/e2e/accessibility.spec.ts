import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { disableWebGL } from './helpers'

async function seriousProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(', ')}`)
}

for (const anchor of ['', '#smoke', '#buy']) {
  test(`axe finds nothing serious at /${anchor}`, async ({ page }) => {
    await page.goto(`/${anchor}`)
    await page.waitForTimeout(500)
    expect(await seriousProblems(page)).toEqual([])
  })
}

test('axe finds nothing serious in the bag and the checkout', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nocturne-bag', '{"50":2,"100":1}'))
  for (const path of ['/bag', '/checkout']) {
    await page.goto(path)
    await expect(page.getByTestId('total')).toBeVisible()
    expect(await seriousProblems(page)).toEqual([])
  }
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('Enter your name')).toBeVisible()
  expect(await seriousProblems(page)).toEqual([])
})

test('axe finds nothing serious without WebGL', async ({ page }) => {
  await disableWebGL(page)
  await page.goto('/')
  expect(await seriousProblems(page)).toEqual([])
})
