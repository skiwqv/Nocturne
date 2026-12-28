import { describe, expect, it } from 'vitest'
import { QualityControl, pixelRatioFor } from '~/engine/quality'

const GOOD = 1 / 60
const SLOW = 1 / 20

/** Feeds frames of one length for a while. Returns how many times the scale changed. */
function run(quality: QualityControl, frame: number, seconds: number): number {
  let changes = 0
  for (let time = 0; time < seconds; time += frame) if (quality.update(frame)) changes += 1
  return changes
}

describe('pixelRatioFor', () => {
  it('never goes above 2 or above 2.1 million pixels', () => {
    expect(pixelRatioFor(390, 800, 3)).toBe(2)
    expect(pixelRatioFor(1280, 760, 1)).toBe(1)
    const ratio = pixelRatioFor(2560, 1440, 2)
    expect(2560 * 1440 * ratio * ratio).toBeCloseTo(2.1e6)
  })
})

describe('QualityControl', () => {
  it('leaves a smooth page alone', () => {
    const quality = new QualityControl(0.024)
    expect(run(quality, GOOD, 60)).toBe(0)
    expect(quality.scale).toBe(1)
  })

  it('ignores a few slow frames and the gap after a hidden tab', () => {
    const quality = new QualityControl(0.024)
    for (let i = 0; i < 20; i++) quality.update(SLOW)
    quality.update(30)
    expect(quality.scale).toBe(1)
  })

  it('goes down on a slow GPU, but not below a half', () => {
    const quality = new QualityControl(0.024)
    run(quality, SLOW, 60)
    expect(quality.scale).toBe(0.5)
  })

  it('comes back up after the page has been smooth for a while', () => {
    const quality = new QualityControl(0.024)
    run(quality, SLOW, 3)
    expect(quality.scale).toBeCloseTo(0.8)
    run(quality, GOOD, 7)
    expect(quality.scale).toBeCloseTo(0.8)
    run(quality, GOOD, 2)
    expect(quality.scale).toBe(1)
  })

  it('waits longer after every failed attempt, so the picture does not flicker', () => {
    const quality = new QualityControl(0.024)
    let changes = 0
    // A GPU that is smooth at 0.8 and slow at 1.
    for (let time = 0; time < 240;) {
      const frame = quality.scale > 0.9 ? SLOW : GOOD
      if (quality.update(frame)) changes += 1
      time += frame
    }
    expect(changes).toBeLessThan(12)
  })
})
