import { BottleRenderer } from './BottleRenderer'
import { createEmitterUniforms, packEmitters } from './emitters'
import { FluidSim } from './FluidSim'
import { FullscreenTriangle } from './gl/FullscreenTriangle'
import type { ParallelCompile, Program } from './gl/Program'
import { clamp, mix } from './math'
import { Pointer } from './Pointer'
import { QualityControl, pixelRatioFor } from './quality'
import type { BottleSize, Viewport } from './story'
import { SIZE_SCALE, blendStory, createStoryFrame } from './story'
import { LabelTexture, WordTexture, loadFonts } from './TextTexture'

export type { BottleSize } from './story'

export interface SmokeEngine {
  setProgress(progress: number): void
  setBottleSize(size: BottleSize): void
  puff(): void
  destroy(): void
  /** Only in screenshot builds: runs a fixed number of steps and draws one frame. */
  renderStill?(progress: number, steps: number): void
}

export interface EngineOptions {
  name: string
  /** The line under the name on the label. */
  kind: string
  words: readonly string[]
  reducedMotion: boolean
  /** The smoke is gone for good. The page has to live without it. */
  onFail: () => void
}

const PHONE_WIDTH = 760
/** Steps run before the first picture, so the page opens with smoke already in the air. */
const WARM_UP_STEPS = 90
/** Spread over half a second, so the page can still react to a tap. */
const WARM_UP_STEPS_PER_FRAME = 3
const WARM_UP_DT = 1 / 50
/** With reduced motion the smoke moves this much, and only when the visitor scrolls. */
const STILL_STEPS = 4
const SCREENSHOT_DT = 1 / 40
const MIN_DT = 0.004
const MAX_DT = 0.025
const PUFF_SECONDS = 0.4
const RESIZE_DELAY = 120
const RESTORE_TIMEOUT = 3000
/** How fast a value reaches its target, per second. The same on 60 and 120 Hz. */
const LOOK_SPEED = 3.1
const SIZE_SPEED = 7.7

/** Everything that lives on the GPU. Lost together, rebuilt together. */
interface Scene {
  triangle: FullscreenTriangle
  sim: FluidSim
  bottle: BottleRenderer
  word: WordTexture
  label: LabelTexture
  programs: readonly Program[]
}

/** Returns `null` if this browser or GPU cannot run the smoke. */
export function createEngine(canvas: HTMLCanvasElement, options: EngineOptions): SmokeEngine | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl || isSoftware(gl) || !enableFloatTargets(gl)) return null
  try {
    return new Engine(canvas, gl, options)
  }
  catch (error) {
    console.info('The smoke is off:', error)
    return null
  }
}

/**
 * Without a real GPU some browsers draw on the processor, and the page freezes. The option
 * `failIfMajorPerformanceCaveat` should prevent that, but not every browser respects it.
 */
function isSoftware(gl: WebGL2RenderingContext): boolean {
  // Firefox tells the name right away. Others hide it behind an extension.
  let name = String(gl.getParameter(gl.RENDERER))
  if (name === 'WebKit WebGL') {
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
}

function enableFloatTargets(gl: WebGL2RenderingContext): boolean {
  return Boolean(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))
}

class Engine implements SmokeEngine {
  /** Exists only in screenshot builds. */
  declare renderStill?: (progress: number, steps: number) => void

  private scene: Scene | null = null
  private ready = false
  private destroyed = false

  private readonly viewport: Viewport = { aspect: 1, phone: false }
  private width = 0
  private height = 0
  private readonly quality: QualityControl

  private readonly story = createStoryFrame()
  private readonly emitters = createEmitterUniforms()
  private readonly pointer: Pointer

  private progress = 0
  private size: BottleSize = 50
  private sizeScale = SIZE_SCALE[50]
  private drawnWord = -1
  private lookX = 0
  private lookY = 0
  private puffLeft = 0

  private time = 0
  private lastFrame = 0
  private warmUpLeft = WARM_UP_STEPS
  private frameRequest = 0
  private resizeTimer = 0
  private restoreTimer = 0
  private readonly resizeObserver = new ResizeObserver(() => this.scheduleResize())

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly options: EngineOptions,
  ) {
    this.measure()
    this.quality = new QualityControl(this.viewport.phone ? 0.036 : 0.024)
    this.pointer = new Pointer(canvas)
    this.scene = this.createScene()

    canvas.addEventListener('webglcontextlost', this.onContextLost)
    canvas.addEventListener('webglcontextrestored', this.onContextRestored)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.resizeObserver.observe(canvas)
    if (!options.reducedMotion) this.pointer.listen()
    loadFonts().then(() => this.redrawText(), () => { /* the fallback fonts stay */ })

    if (__SCREENSHOTS__) this.enableScreenshots()
    else this.requestFrame()
  }

  setProgress(progress: number): void {
    this.progress = progress
    this.requestFrame()
  }

  setBottleSize(size: BottleSize): void {
    this.size = size
    if (this.options.reducedMotion) this.sizeScale = SIZE_SCALE[size]
    if (this.ready) this.scene?.label.draw(this.options.name, this.options.kind, size)
    this.requestFrame()
  }

  puff(): void {
    if (!this.options.reducedMotion) this.puffLeft = PUFF_SECONDS
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.stopFrames()
    clearTimeout(this.resizeTimer)
    clearTimeout(this.restoreTimer)
    this.resizeObserver.disconnect()
    this.pointer.stop()
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.destroyScene()
  }

  // ---------- Frames ----------

  private requestFrame(): void {
    if (__SCREENSHOTS__ || this.frameRequest || this.destroyed || !this.scene || document.hidden) return
    this.frameRequest = requestAnimationFrame(this.onFrame)
  }

  private stopFrames(): void {
    cancelAnimationFrame(this.frameRequest)
    this.frameRequest = 0
  }

  private readonly onFrame = (now: number) => {
    this.frameRequest = 0
    const elapsed = (now - this.lastFrame) / 1000
    this.lastFrame = now

    if (!this.ready) {
      this.tryToFinishPrograms()
      this.requestFrame()
      return
    }
    if (this.warmUpLeft > 0) {
      const steps = Math.min(WARM_UP_STEPS_PER_FRAME, this.warmUpLeft)
      this.warmUpLeft -= steps
      this.simulate(steps, WARM_UP_DT)
      if (this.warmUpLeft === 0) this.draw()
      this.requestFrame()
      return
    }
    if (this.options.reducedMotion) {
      // No next frame: the picture waits for a scroll, a new size or a resize.
      this.simulate(STILL_STEPS, WARM_UP_DT)
      this.draw()
      return
    }

    if (this.quality.update(elapsed)) this.applyResolution()
    const dt = clamp(elapsed, MIN_DT, MAX_DT)
    this.follow(dt)
    this.simulate(1, dt)
    this.draw()
    this.requestFrame()
  }

  /** Moves the slow values towards their targets. */
  private follow(dt: number): void {
    const look = 1 - Math.exp(-LOOK_SPEED * dt)
    this.lookX = mix(this.lookX, this.pointer.lookX, look)
    this.lookY = mix(this.lookY, this.pointer.lookY, look)
    this.sizeScale = mix(this.sizeScale, SIZE_SCALE[this.size], 1 - Math.exp(-SIZE_SPEED * dt))
  }

  private simulate(steps: number, dt: number): void {
    const { scene, story, viewport } = this
    if (!scene) return
    blendStory(story, this.progress, viewport, this.sizeScale)
    if (story.wordIndex !== this.drawnWord) this.drawWord(scene)
    for (let i = 0; i < steps; i++) {
      this.time += dt
      packEmitters(this.emitters, story, viewport, this.time, this.puffLeft > 0)
      this.puffLeft = Math.max(0, this.puffLeft - dt)
      scene.sim.step(dt, this.time, story, this.emitters, this.pointer, scene.word.texture)
      this.pointer.clearPush()
    }
  }

  private draw(): void {
    const { scene, story } = this
    if (!scene) return
    const sway = this.options.reducedMotion ? 0 : Math.sin(this.time * 0.35) * 0.07
    const yaw = story.bottleYaw + this.lookX * 0.35 + sway
    const pitch = 0.07 + this.lookY * 0.16
    scene.bottle.draw(
      story, this.viewport, this.time, scene.sim, scene.word.texture, scene.label.texture, yaw, pitch,
    )
  }

  // ---------- Text ----------

  private drawWord(scene: Scene): void {
    this.drawnWord = this.story.wordIndex
    const screenWidth = Math.floor(this.width * this.pixelRatio)
    scene.word.draw(this.options.words[this.drawnWord] ?? '', screenWidth, this.viewport)
  }

  private redrawText(): void {
    if (!this.ready || !this.scene) return
    this.drawWord(this.scene)
    this.scene.label.draw(this.options.name, this.options.kind, this.size)
    this.requestFrame()
  }

  // ---------- Size ----------

  private get pixelRatio(): number {
    return pixelRatioFor(this.width, this.height, window.devicePixelRatio)
  }

  private measure(): void {
    this.width = Math.max(1, this.canvas.clientWidth)
    this.height = Math.max(1, this.canvas.clientHeight)
    this.viewport.aspect = this.width / this.height
    this.viewport.phone = this.width <= PHONE_WIDTH
  }

  private applyResolution(): void {
    const ratio = this.pixelRatio * this.quality.scale
    this.canvas.width = Math.max(1, Math.floor(this.width * ratio))
    this.canvas.height = Math.max(1, Math.floor(this.height * ratio))
  }

  private scheduleResize(): void {
    clearTimeout(this.resizeTimer)
    this.resizeTimer = window.setTimeout(() => this.resize(), RESIZE_DELAY)
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    const unchanged = clientWidth === this.width && clientHeight === this.height
    // Until the shaders are ready there is nothing to resize: the scene measures itself then.
    if (unchanged || !this.scene || !this.ready) return
    this.measure()
    this.applyResolution()
    this.scene.sim.resize(this.viewport)
    this.redrawText()
    // Changing the canvas size clears it. Draw now, or it blinks.
    this.simulate(1, WARM_UP_DT)
    this.draw()
  }

  // ---------- Life on the GPU ----------

  private createScene(): Scene {
    const { gl } = this
    this.ready = false
    this.drawnWord = -1
    this.applyResolution()
    const triangle = new FullscreenTriangle(gl)
    const sim = new FluidSim(gl, triangle, this.viewport)
    const bottle = new BottleRenderer(gl, triangle)
    const word = new WordTexture(gl)
    const label = new LabelTexture(gl)
    return { triangle, sim, bottle, word, label, programs: [...sim.programs, ...bottle.programs] }
  }

  private destroyScene(): void {
    const { scene } = this
    this.scene = null
    this.ready = false
    if (!scene) return
    scene.sim.destroy()
    scene.bottle.destroy()
    scene.word.destroy()
    scene.label.destroy()
    scene.triangle.destroy()
  }

  /** The driver compiles shaders in the background. Checks on it once a frame. */
  private tryToFinishPrograms(): void {
    const { gl, scene } = this
    if (!scene) return
    const parallel: ParallelCompile | null = gl.getExtension('KHR_parallel_shader_compile')
    if (parallel && !scene.programs.every(program => program.isReady(parallel))) return
    try {
      this.finishPrograms(scene)
    }
    catch (error) {
      if (!gl.isContextLost()) this.fail(error)
    }
  }

  private finishPrograms(scene: Scene): void {
    for (const program of scene.programs) program.finish()
    this.ready = true
    scene.label.draw(this.options.name, this.options.kind, this.size)
    // The window could have changed while the shaders were compiling.
    this.resize()
  }

  private fail(reason: unknown): void {
    console.info('The smoke is off:', reason)
    this.destroy()
    this.options.onFail()
  }

  private readonly onContextLost = (event: Event) => {
    event.preventDefault() // tells the browser that we can recover
    this.stopFrames()
    this.scene = null // the GPU has already dropped everything
    this.ready = false
    this.restoreTimer = window.setTimeout(() => this.fail('the GPU did not come back'), RESTORE_TIMEOUT)
  }

  private readonly onContextRestored = () => {
    clearTimeout(this.restoreTimer)
    try {
      if (!enableFloatTargets(this.gl)) throw new Error('float textures are gone')
      this.measure()
      this.scene = this.createScene()
      this.warmUpLeft = WARM_UP_STEPS
      this.requestFrame()
    }
    catch (error) {
      this.fail(error)
    }
  }

  private readonly onVisibility = () => {
    if (document.hidden) this.stopFrames()
    else this.requestFrame()
  }

  private enableScreenshots(): void {
    if (!__SCREENSHOTS__) return // lets the bundler drop the rest
    if (this.scene) this.finishPrograms(this.scene)
    this.simulate(1, WARM_UP_DT)
    this.renderStill = (progress, steps) => {
      this.progress = progress
      this.simulate(steps, SCREENSHOT_DT)
      this.draw()
    }
  }
}
