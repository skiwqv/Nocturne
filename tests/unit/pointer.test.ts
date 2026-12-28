import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Pointer } from '~/engine/Pointer'

describe('Pointer', () => {
  const events = new EventTarget()
  let pointer: Pointer

  function fire(type: string, clientX = 0, clientY = 0) {
    events.dispatchEvent(Object.assign(new Event(type), { clientX, clientY }))
  }

  beforeEach(() => {
    vi.stubGlobal('window', events)
    pointer = new Pointer({ clientWidth: 400, clientHeight: 800 } as HTMLCanvasElement)
    pointer.listen()
  })
  afterEach(() => {
    pointer.stop()
    vi.unstubAllGlobals()
  })

  it('pushes the smoke the way the cursor goes', () => {
    fire('pointermove', 100, 400)
    fire('pointermove', 140, 360)
    expect(pointer.pushX).toBeCloseTo(0.45)
    expect(pointer.pushY).toBeCloseTo(0.45)
    expect(pointer.dye).toBeGreaterThan(0)
  })

  it.each(['pointerdown', 'pointercancel'])('does not jump to a new place after %s', (type) => {
    fire('pointermove', 10, 10)
    fire(type, 390, 790)
    fire('pointermove', 390, 790)
    expect(pointer.pushX).toBe(0)
    expect(pointer.pushY).toBe(0)
    expect(pointer.dye).toBe(0)
  })

  it('stops listening', () => {
    pointer.stop()
    fire('pointermove', 100, 400)
    expect(pointer.x).toBe(-9)
  })
})
