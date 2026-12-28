import { describe, expect, it } from 'vitest'
import { createEmitterUniforms, packEmitters } from '~/engine/emitters'
import { blendStory, createStoryFrame } from '~/engine/story'

const viewport = { aspect: 1.6, phone: false }
const NECK_AMOUNT = 3 * 4 + 3

function packAt(progress: number, puffing = false) {
  const frame = createStoryFrame()
  const uniforms = createEmitterUniforms()
  blendStory(frame, progress, viewport, 1)
  packEmitters(uniforms, frame, viewport, 0, puffing)
  return { frame, uniforms }
}

describe('packEmitters', () => {
  it('lets nothing out of a closed bottle', () => {
    expect(packAt(0).uniforms.sources[NECK_AMOUNT]).toBe(0)
    expect(packAt(4).uniforms.sources[NECK_AMOUNT]).toBe(0)
  })

  it('lets scent out once the cap is off, from right above the neck', () => {
    const { frame, uniforms } = packAt(1)
    expect(uniforms.sources[NECK_AMOUNT]).toBeGreaterThan(1)
    expect(uniforms.sources[3 * 4]).toBeCloseTo(frame.bottleX)
    expect(uniforms.sources[3 * 4 + 1]).toBeGreaterThan(frame.bottleY + 0.74 * frame.bottleScale)
  })

  it('puffs hard even through a closed cap', () => {
    expect(packAt(4, true).uniforms.sources[NECK_AMOUNT]).toBe(60)
  })
})
