import { describe, expect, it } from 'vitest'
import { clockAt, progressFromScroll, textOpacity } from '~/utils/progress'

describe('progressFromScroll', () => {
  const section = 1444
  const viewport = 760
  const centre = (scene: number) => scene * section + (section - viewport) / 2

  it.each([0, 1, 2, 3, 4])('is exactly %i in the middle of that section', (scene) => {
    expect(progressFromScroll(centre(scene), section, viewport)).toBeCloseTo(scene)
  })

  it('stays within 0 and 4 at both ends of the page', () => {
    expect(progressFromScroll(-50, section, viewport)).toBe(0)
    expect(progressFromScroll(section * 9, section, viewport)).toBe(4)
  })

  it('does not divide by zero before the layout is ready', () => {
    expect(progressFromScroll(100, 0, viewport)).toBe(0)
  })
})

describe('clockAt', () => {
  it.each([[0, '21:00'], [1, '21:10'], [2, '01:00'], [3, '07:00'], [4, '08:00']])('scene %i happens at %s', (scene, time) => {
    expect(clockAt(scene)).toBe(time)
  })

  it('passes midnight between bergamot and smoke', () => {
    expect(clockAt(1.74)).toBe('00:00')
  })
})

describe('textOpacity', () => {
  it('is solid at its scene and gone halfway to the next', () => {
    expect(textOpacity(2, 2)).toBe(1)
    expect(textOpacity(2.24, 2)).toBe(1)
    expect(textOpacity(2.42, 2)).toBe(0)
    expect(textOpacity(2.33, 2)).toBeCloseTo(0.5)
  })
})
