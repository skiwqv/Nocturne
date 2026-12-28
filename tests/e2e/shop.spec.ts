import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { disableWebGL, watchConsole } from './helpers'

async function fillBag(page: Page, bag: Record<string, number>) {
  await page.goto('/bag')
  await page.evaluate(saved => localStorage.setItem('nocturne-bag', saved), JSON.stringify(bag))
  await page.reload()
}

async function fillForm(page: Page) {
  await page.getByLabel('Full name').fill('Ann Example')
  await page.getByLabel('Email').fill('ann@example.com')
  await page.getByLabel('Address').fill('1 Night Street')
  await page.getByLabel('City').fill('Lisbon')
  await page.getByLabel('Postcode').fill('1000-001')
  await page.getByLabel('Country').fill('Portugal')
}

test('from the landing to a placed order', async ({ page }) => {
  const problems = watchConsole(page)
  await page.goto('/#buy')
  await page.getByRole('radio', { name: '100 ml', exact: true }).check()
  await page.getByRole('button', { name: 'Add to bag' }).click()
  await page.getByRole('link', { name: 'View bag' }).click()

  await expect(page).toHaveURL('/bag')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your bag')
  await page.getByRole('button', { name: 'One 100 ml more' }).click()
  await expect(page.getByTestId('total')).toHaveText('€276')
  await page.getByRole('link', { name: 'Checkout' }).click()

  await expect(page).toHaveURL('/checkout')
  await fillForm(page)
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good night')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByText('Thank you, Ann.')).toBeVisible()
  await expect(page.getByTestId('bag-count')).toHaveText('0')
  expect(problems).toEqual([])
})

test('the bag changes quantities, removes lines and stops at 9', async ({ page }) => {
  await fillBag(page, { 30: 1, 100: 8 })
  await expect(page.getByTestId('total')).toHaveText('€1172')

  await page.getByRole('button', { name: 'One 100 ml more' }).click()
  await expect(page.getByRole('button', { name: 'One 100 ml more' })).toBeDisabled()

  await page.getByRole('button', { name: 'Remove 30 ml' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByTestId('bag-count')).toHaveText('9')
})

test('the form explains mistakes and sends nothing anywhere', async ({ page }) => {
  await fillBag(page, { 50: 1 })
  await page.goto('/checkout')
  const sent: string[] = []
  page.on('request', request => request.method() !== 'GET' && sent.push(request.url()))

  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByLabel('Full name')).toBeFocused()
  await expect(page.getByLabel('Full name')).toHaveAccessibleDescription('Enter your name')

  await fillForm(page)
  await page.getByLabel('Email').fill('ann@example')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByLabel('Email')).toBeFocused()
  await expect(page.getByLabel('Email')).toHaveAccessibleDescription('Enter an email like name@example.com')

  await page.getByLabel('Email').fill('ann@example.com')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('Thank you, Ann.')).toBeVisible()
  expect(sent).toEqual([])
})

test('empty pages lead back to the shop', async ({ page }) => {
  for (const path of ['/checkout', '/bag']) {
    await page.goto(path)
    await page.getByRole('link', { name: 'Choose a size' }).click()
    await expect(page.locator('header [aria-hidden]')).toHaveText('08:00')
    await expect(page.locator('#buy .panel')).toBeInViewport()
  }
})

for (const path of ['/bag', '/checkout']) {
  test(`${path} opens directly without console errors`, async ({ page }) => {
    const problems = watchConsole(page)
    await page.goto(path)
    await expect(page.getByRole('link', { name: 'Choose a size' })).toBeVisible()
    await expect(page.locator('header [aria-hidden]')).toHaveText('08:00')
    expect(problems).toEqual([])
  })
}

test('one canvas lives through all pages', async ({ page }) => {
  await page.goto('/')
  const mark = () => page.evaluate(() => document.querySelector('canvas')?.dataset.mark)
  const hasCanvas = await page.locator('canvas').count() > 0
  test.skip(!hasCanvas, 'no GPU here')
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    if (canvas) canvas.dataset.mark = 'same'
  })
  await page.getByRole('link', { name: /Bag/ }).click()
  await expect(page).toHaveURL('/bag')
  await expect(page.locator('header [aria-hidden]')).toHaveText('08:00')
  expect(await mark()).toBe('same')
})

test('the shop works without WebGL', async ({ page }) => {
  await disableWebGL(page)
  await fillBag(page, { 50: 2 })
  await page.getByRole('link', { name: 'Checkout' }).click()
  await fillForm(page)
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('your 2 bottles')).toBeVisible()
})

for (const width of [360, 768, 1920]) {
  test(`shop pages have no sideways scroll at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'one browser is enough')
    await page.setViewportSize({ width, height: 800 })
    await fillBag(page, { 30: 9, 50: 9, 100: 9 })
    for (const path of ['/bag', '/checkout']) {
      await page.goto(path)
      await expect(page.getByTestId('total')).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBe(0)
    }
  })
}
