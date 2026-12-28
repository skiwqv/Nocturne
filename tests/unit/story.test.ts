import { describe, expect, it } from 'vitest'
import { blendStory, createStoryFrame, scenes } from '~/engine/story'

const desktop = { aspect: 1280 / 760, phone: false }
const phone = { aspect: 390 / 800, phone: true }

function frameAt(progress: number, viewport = desktop, sizeScale = 0.92) {
  const frame = createStoryFrame()
  blendStory(frame, progress, viewport, sizeScale)
  return frame
}

describe('blendStory', () => {
  it.each([0, 1, 2, 3, 4])('shows scene %i unmixed at its own position', (index) => {
    const frame = frameAt(index)
    expect(Array.from(frame.smokeA)).toEqual(Array.from(new Float32Array(scenes[index]!.smokeA)))
    expect(frame.buoyancy).toBeCloseTo(scenes[index]!.buoyancy)
    expect(frame.emitters[0]!.amount).toBeCloseTo(scenes[index]!.emitters[0]!.amount)
  })

  it('holds a scene until 0.22 and is halfway at 0.5', () => {
    expect(frameAt(0.22).buoyancy).toBeCloseTo(0.5)
    expect(frameAt(0.5).buoyancy).toBeCloseTo((0.5 + 0.75) / 2)
    expect(frameAt(0.78).buoyancy).toBeCloseTo(0.75)
  })

  it('makes leather smoke sink', () => {
    expect(frameAt(3).buoyancy).toBeLessThan(0)
  })

  it('takes the cap off after the first scene and puts it back for the shop', () => {
    expect(frameAt(0.18).capLift).toBe(0)
    expect(frameAt(0.8).capLift).toBe(1)
    expect(frameAt(3.25).capLift).toBe(1)
    expect(frameAt(3.8).capLift).toBe(0)
  })

  it('dissolves the word between scenes and feeds it into the smoke', () => {
    expect(frameAt(1)).toMatchObject({ wordVisibility: 1, wordRelease: 0, wordIndex: 1 })
    expect(frameAt(1.335).wordVisibility).toBeCloseTo(0.5)
    expect(frameAt(1.335).wordRelease).toBeCloseTo(2.6)
    expect(frameAt(1.48).wordVisibility).toBe(0)
    expect(frameAt(4).wordVisibility).toBe(0)
  })

  it('applies the chosen size only in the shop', () => {
    expect(frameAt(0, desktop, 1.04).bottleScale).toBeCloseTo(0.27)
    expect(frameAt(4, desktop, 1.04).bottleScale).toBeCloseTo(0.31 * 1.04)
  })

  it('has its own bottle positions on a phone', () => {
    expect(frameAt(4, phone).bottleY).toBeCloseTo(0.7)
    expect(frameAt(4).bottleX).toBeLessThan(desktop.aspect / 2)
  })

  it('clamps positions outside the story', () => {
    expect(frameAt(9).buoyancy).toBe(frameAt(4).buoyancy)
    expect(frameAt(-1).buoyancy).toBe(frameAt(0).buoyancy)
  })
})
