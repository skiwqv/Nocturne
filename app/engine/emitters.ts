import type { StoryFrame, Viewport } from './story'
import { BOTTLE_HALF_SIZE, EMITTER_COUNT, NECK_EMITTER } from './story'

/** The emitters packed the way the shaders read them. */
export interface EmitterUniforms {
  /** x, y, radius, amount for each emitter. */
  sources: Float32Array
  /** x, y for each emitter. */
  forces: Float32Array
  /** Amount of the first and the second colour for each emitter. */
  dyes: Float32Array
}

export function createEmitterUniforms(): EmitterUniforms {
  return {
    sources: new Float32Array(EMITTER_COUNT * 4),
    forces: new Float32Array(EMITTER_COUNT * 2),
    dyes: new Float32Array(EMITTER_COUNT * 2),
  }
}

/** Places the emitters for this moment and lets them sway and breathe a little. */
export function packEmitters(
  out: EmitterUniforms, frame: StoryFrame, viewport: Viewport, time: number, puffing: boolean,
): void {
  const { sources, forces, dyes } = out
  frame.emitters.forEach((emitter, index) => {
    const isNeck = index === NECK_EMITTER
    const sway = Math.sin(time * (0.31 + index * 0.13) + index * 2) * 0.07
    const breath = 0.55 + 0.45 * Math.sin(time * (0.8 + index * 0.37) + index * 1.9)
    const open = !isNeck || frame.capLift > 0.7

    sources[index * 4] = isNeck ? frame.bottleX : viewport.aspect / 2 * (1 + emitter.x) + sway
    sources[index * 4 + 1] = isNeck ? neckY(frame, 0.32) : emitter.y
    sources[index * 4 + 2] = emitter.radius
    sources[index * 4 + 3] = open ? emitter.amount * breath * (viewport.phone ? 0.8 : 1) : 0
    forces[index * 2] = emitter.forceX + Math.sin(time * 0.7 + index) * 0.5
    forces[index * 2 + 1] = emitter.forceY
    dyes[index * 2] = emitter.dyeA
    dyes[index * 2 + 1] = emitter.dyeB
  })

  if (puffing) {
    sources[NECK_EMITTER * 4 + 1] = neckY(frame, 0.3)
    sources[NECK_EMITTER * 4 + 2] = 0.05
    sources[NECK_EMITTER * 4 + 3] = 60
    forces[NECK_EMITTER * 2 + 1] = 20
    dyes[NECK_EMITTER * 2] = 0.3
    dyes[NECK_EMITTER * 2 + 1] = 1
  }
}

function neckY(frame: StoryFrame, above: number): number {
  return frame.bottleY + (BOTTLE_HALF_SIZE.y + above) * frame.bottleScale
}
