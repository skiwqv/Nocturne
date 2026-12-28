import type { FluidSim } from './FluidSim'
import type { FullscreenTriangle } from './gl/FullscreenTriangle'
import { Program } from './gl/Program'
import sceneSource from './shaders/scene.frag.glsl?raw'
import type { StoryFrame, Viewport } from './story'
import { BOTTLE_HALF_SIZE } from './story'

const LIQUID_LEVEL = 0.36

/** Draws the finished picture on the screen: pass 7 of every frame. */
export class BottleRenderer {
  private readonly scene: Program
  readonly programs: readonly Program[]

  constructor(private readonly gl: WebGL2RenderingContext, private readonly triangle: FullscreenTriangle) {
    this.scene = new Program(gl, 'scene', sceneSource)
    this.programs = [this.scene]
  }

  draw(
    frame: StoryFrame, viewport: Viewport, time: number, sim: FluidSim,
    word: WebGLTexture, label: WebGLTexture, yaw: number, pitch: number,
  ): void {
    const { gl, scene } = this
    scene.use(null)
    scene.setTexture('dyeMap', sim.dyeTexture)
    scene.setTexture('wordMap', word)
    scene.setTexture('labelMap', label)
    scene.setFloat('aspect', viewport.aspect)
    scene.setFloat('time', time)
    scene.setVec2('resolution', gl.drawingBufferWidth, gl.drawingBufferHeight)
    scene.setVec2('dyeTexel', 1 / sim.dyeWidth, 1 / sim.dyeHeight)
    scene.setColor('smokeA', frame.smokeA)
    scene.setColor('smokeB', frame.smokeB)
    scene.setColor('liquidTint', frame.liquid)
    scene.setVec3('bottle', frame.bottleX, frame.bottleY, frame.bottleScale)
    scene.setVec2('bottleRotation', yaw, pitch)
    scene.setVec3('bottleSize', BOTTLE_HALF_SIZE.x, BOTTLE_HALF_SIZE.y, BOTTLE_HALF_SIZE.z)
    scene.setFloat('liquidLevel', LIQUID_LEVEL)
    scene.setFloat('capLift', frame.capLift)
    scene.setFloat('wordVisibility', frame.wordVisibility)
    scene.setFloat('shadeLeft', frame.shadeLeft)
    scene.setFloat('shadeRight', frame.shadeRight)
    scene.setVec2('shadeSpan', frame.shadeFrom, frame.shadeTo)
    this.triangle.draw()
  }

  destroy(): void {
    this.scene.destroy()
  }
}
