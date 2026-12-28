import type { EmitterUniforms } from './emitters'
import type { FullscreenTriangle } from './gl/FullscreenTriangle'
import { Program } from './gl/Program'
import { RenderTarget, SwapTarget } from './gl/RenderTarget'
import type { Pointer } from './Pointer'
import type { StoryFrame, Viewport } from './story'
import advectSource from './shaders/advect.frag.glsl?raw'
import copySource from './shaders/copy.frag.glsl?raw'
import divergenceSource from './shaders/divergence.frag.glsl?raw'
import dyeSource from './shaders/dye.frag.glsl?raw'
import forceSource from './shaders/force.frag.glsl?raw'
import pressureSource from './shaders/pressure.frag.glsl?raw'
import subtractSource from './shaders/subtract.frag.glsl?raw'

const PRESSURE_STEPS = 16
const VELOCITY_FADE = 0.12

/** Rows of the grids. The air can be coarse, the dye is what people see. */
const VELOCITY_ROWS = { phone: 128, desktop: 150 } as const
const DYE_ROWS = { phone: 460, desktop: 620 } as const

/** The grids that hold the state of the smoke. */
interface Grids {
  velocity: SwapTarget
  pressure: SwapTarget
  divergence: RenderTarget
  dye: SwapTarget
}

/** Physics of the smoke: passes 1 to 6 of every frame. */
export class FluidSim {
  private readonly force: Program
  private readonly divergence: Program
  private readonly pressure: Program
  private readonly subtract: Program
  private readonly advect: Program
  private readonly dye: Program
  private readonly copy: Program
  readonly programs: readonly Program[]

  private grids: Grids
  private aspect: number

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly triangle: FullscreenTriangle,
    viewport: Viewport,
  ) {
    this.force = new Program(gl, 'force', forceSource)
    this.divergence = new Program(gl, 'divergence', divergenceSource)
    this.pressure = new Program(gl, 'pressure', pressureSource)
    this.subtract = new Program(gl, 'subtract', subtractSource)
    this.advect = new Program(gl, 'advect', advectSource)
    this.dye = new Program(gl, 'dye', dyeSource)
    this.copy = new Program(gl, 'copy', copySource)
    this.programs = [this.force, this.divergence, this.pressure, this.subtract, this.advect, this.dye, this.copy]
    this.aspect = viewport.aspect
    this.grids = this.createGrids(viewport)
  }

  get dyeTexture(): WebGLTexture {
    return this.grids.dye.texture
  }

  get dyeWidth(): number {
    return this.grids.dye.width
  }

  get dyeHeight(): number {
    return this.grids.dye.height
  }

  /** New grids for a new window shape. The smoke moves over, the old grids are deleted. */
  resize(viewport: Viewport): void {
    const old = this.grids
    this.aspect = viewport.aspect
    this.grids = this.createGrids(viewport)
    this.copyInto(this.grids.velocity, old.velocity)
    this.copyInto(this.grids.dye, old.dye)
    destroyGrids(old)
  }

  step(
    dt: number, time: number, frame: StoryFrame, emitters: EmitterUniforms, pointer: Pointer, word: WebGLTexture,
  ): void {
    const { velocity, pressure, divergence, dye } = this.grids

    this.begin(this.force, velocity.next, velocity, dt, time)
    this.force.setTexture('velocityMap', velocity.texture)
    this.force.setTexture('dyeMap', dye.texture)
    this.force.setVec4Array('emitters', emitters.sources)
    this.force.setVec2Array('emitterForces', emitters.forces)
    this.force.setVec2('pointer', pointer.x, pointer.y)
    this.force.setVec2('pointerPush', pointer.pushX, pointer.pushY)
    this.force.setFloat('buoyancy', frame.buoyancy)
    this.force.setFloat('curl', frame.curl * 22)
    this.triangle.draw()
    velocity.swap()

    this.begin(this.divergence, divergence, velocity, dt, time)
    this.divergence.setTexture('velocityMap', velocity.texture)
    this.triangle.draw()

    // Starts from the pressure of the last frame, so 16 steps are enough.
    for (let i = 0; i < PRESSURE_STEPS; i++) {
      this.begin(this.pressure, pressure.next, velocity, dt, time)
      this.pressure.setTexture('pressureMap', pressure.texture)
      this.pressure.setTexture('divergenceMap', divergence.texture)
      this.triangle.draw()
      pressure.swap()
    }

    this.begin(this.subtract, velocity.next, velocity, dt, time)
    this.subtract.setTexture('velocityMap', velocity.texture)
    this.subtract.setTexture('pressureMap', pressure.texture)
    this.triangle.draw()
    velocity.swap()

    this.begin(this.advect, velocity.next, velocity, dt, time)
    this.advect.setTexture('velocityMap', velocity.texture)
    this.advect.setFloat('fade', VELOCITY_FADE)
    this.triangle.draw()
    velocity.swap()

    this.begin(this.dye, dye.next, dye, dt, time)
    this.dye.setTexture('dyeMap', dye.texture)
    this.dye.setTexture('velocityMap', velocity.texture)
    this.dye.setTexture('wordMap', word)
    this.dye.setVec4Array('emitters', emitters.sources)
    this.dye.setVec2Array('emitterDyes', emitters.dyes)
    this.dye.setVec2('pointer', pointer.x, pointer.y)
    this.dye.setFloat('pointerDye', pointer.dye)
    this.dye.setFloat('fade', frame.fade * 2.2)
    this.dye.setFloat('wordRelease', frame.wordRelease)
    this.triangle.draw()
    dye.swap()
  }

  destroy(): void {
    destroyGrids(this.grids)
    for (const program of this.programs) program.destroy()
  }

  /** Sets what all passes share. `grid` is the one the shader looks around in. */
  private begin(program: Program, target: RenderTarget, grid: SwapTarget, dt: number, time: number): void {
    program.use(target)
    program.setVec2('texel', 1 / grid.width, 1 / grid.height)
    program.setFloat('aspect', this.aspect)
    program.setFloat('dt', dt)
    program.setFloat('time', time)
  }

  private createGrids({ aspect, phone }: Viewport): Grids {
    const { gl } = this
    const device = phone ? 'phone' : 'desktop'
    const rows = VELOCITY_ROWS[device]
    const columns = Math.max(1, Math.round(rows * aspect))
    const dyeRows = DYE_ROWS[device]
    return {
      velocity: new SwapTarget(gl, columns, rows),
      pressure: new SwapTarget(gl, columns, rows),
      divergence: new RenderTarget(gl, columns, rows),
      dye: new SwapTarget(gl, Math.max(1, Math.round(dyeRows * aspect)), dyeRows),
    }
  }

  private copyInto(target: SwapTarget, source: SwapTarget): void {
    this.copy.use(target.next)
    this.copy.setTexture('source', source.texture)
    this.triangle.draw()
    target.swap()
  }
}

function destroyGrids(grids: Grids): void {
  grids.velocity.destroy()
  grids.pressure.destroy()
  grids.divergence.destroy()
  grids.dye.destroy()
}
