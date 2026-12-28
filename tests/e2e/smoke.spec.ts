import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { allowSoftwareWebGL, watchConsole } from './helpers'

// Small on purpose: drawn on the processor, every pixel counts.
test.use({ viewport: { width: 320, height: 300 }, deviceScaleFactor: 1 })
test.setTimeout(90_000)

interface Counters { textures: number, framebuffers: number, frames: number }
type CountedWindow = Window & { counters: Counters }

/** Counts live WebGL objects and the frames that reach the screen. */
async function countWebGL(page: Page) {
  await page.addInitScript(() => {
    const counters = { textures: 0, framebuffers: 0, frames: 0 }
    Object.assign(window, { counters })
    const gl = WebGL2RenderingContext.prototype
    const { createTexture, deleteTexture, createFramebuffer, deleteFramebuffer, drawArrays } = gl
    gl.createTexture = function () {
      counters.textures += 1
      return createTexture.call(this)
    }
    gl.deleteTexture = function (texture) {
      counters.textures -= 1
      deleteTexture.call(this, texture)
    }
    gl.createFramebuffer = function () {
      counters.framebuffers += 1
      return createFramebuffer.call(this)
    }
    gl.deleteFramebuffer = function (framebuffer) {
      counters.framebuffers -= 1
      deleteFramebuffer.call(this, framebuffer)
    }
    gl.drawArrays = function (...args) {
      if (!this.getParameter(this.FRAMEBUFFER_BINDING)) counters.frames += 1
      drawArrays.apply(this, args)
    }
  })
}

const counters = (page: Page) => page.evaluate(() => ({ ...(window as unknown as CountedWindow).counters }))
const frames = async (page: Page) => (await counters(page)).frames

async function openWithSmoke(page: Page) {
  await allowSoftwareWebGL(page)
  await countWebGL(page)
  await page.goto('/')
  await expect.poll(() => frames(page), { timeout: 60_000 }).toBeGreaterThan(0)
}

/** Does something to the WebGL context through the browser's own testing extension. */
async function useLoseContext(page: Page, action: 'loseContext' | 'restoreContext') {
  await page.evaluate((name) => {
    const holder = window as Window & { lose?: WEBGL_lose_context | null }
    holder.lose ??= document.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    holder.lose?.[name]()
  }, action)
}

test('draws without WebGL errors and hides the plain headings', async ({ page }) => {
  const problems = watchConsole(page)
  await openWithSmoke(page)
  await expect(page.locator('html')).toHaveClass(/smoke/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('position', 'absolute')
  const error = await page.evaluate(() => document.querySelector('canvas')?.getContext('webgl2')?.getError())
  expect(error).toBe(0)
  expect(problems).toEqual([])
})

test('20 window sizes in a row leave no extra textures', async ({ page }) => {
  await openWithSmoke(page)
  const before = await counters(page)
  for (let i = 1; i <= 20; i++) {
    await page.setViewportSize({ width: 300 + i * 5, height: 260 + (i % 3) * 30 })
    await page.waitForTimeout(170) // longer than the resize delay
  }
  await expect.poll(() => page.evaluate(() => document.querySelector('canvas')?.width)).toBeGreaterThan(0)
  const after = await counters(page)
  expect(after.textures).toBe(before.textures)
  expect(after.framebuffers).toBe(before.framebuffers)
})

test('comes back after the GPU context is lost', async ({ page }) => {
  await openWithSmoke(page)
  await useLoseContext(page, 'loseContext')
  await page.waitForTimeout(200)
  const before = await frames(page)
  await useLoseContext(page, 'restoreContext')
  await expect.poll(() => frames(page), { timeout: 60_000 }).toBeGreaterThan(before)
  await expect(page.locator('canvas')).toHaveCount(1)
})

test('becomes the plain page if the context never returns', async ({ page }) => {
  await openWithSmoke(page)
  await useLoseContext(page, 'loseContext')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/smoke/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('position', 'static')
})

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('the smoke stands still until the visitor scrolls', async ({ page }) => {
    await openWithSmoke(page)
    await page.waitForTimeout(1000)
    const still = await frames(page)
    await page.waitForTimeout(1000)
    expect(await frames(page)).toBe(still)

    await page.evaluate(() => window.scrollTo(0, 1500))
    await expect.poll(() => frames(page)).toBeGreaterThan(still)
    await expect(page.locator('header [aria-hidden]')).not.toHaveText('21:00')
  })
})

test('switching reduced motion on frees the old engine', async ({ page }) => {
  await openWithSmoke(page)
  const before = await counters(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => frames(page), { timeout: 60_000 }).toBeGreaterThan(before.frames)
  await page.waitForTimeout(500)
  expect((await counters(page)).textures).toBe(before.textures)
})
