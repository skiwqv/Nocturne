import type { Page } from '@playwright/test'

/** Makes the browser behave like one without WebGL2. Call before `goto`. */
export async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...rest])
    } as typeof original
  })
}

/**
 * CI machines have no GPU, and the site turns the smoke off there. The smoke tests need it
 * anyway, so this lets the browser draw on the processor. Call before `goto`.
 */
export async function allowSoftwareWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return Reflect.apply(original, this, [type, { ...options, failIfMajorPerformanceCaveat: false }])
    } as typeof original
    const getParameter = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (name) {
      return name === WebGL2RenderingContext.RENDERER ? 'Test GPU' : getParameter.call(this, name)
    }
  })
}

/** Collects everything the browser complains about. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = []
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', (message) => {
    // Chromium prints this about its own screen copying when there is no GPU. We never read pixels.
    if (message.text().includes('GPU stall due to ReadPixels')) return
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })
  return problems
}
