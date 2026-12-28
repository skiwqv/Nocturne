import { clamp } from './math'

/** More pixels than this cost time and add nothing people can see. */
const MAX_PIXELS = 2.1e6
const MAX_PIXEL_RATIO = 2

/** Drawing pixels per CSS pixel for a screen of this size. */
export function pixelRatioFor(width: number, height: number, devicePixelRatio: number): number {
  return Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(MAX_PIXELS / Math.max(1, width * height)))
}

const STEP = 0.8
const MIN_SCALE = 0.5
/** This many slow frames in a row, more or less, lower the resolution. */
const SLOW_FRAMES = 45
const FIRST_WAIT = 8
const LONGEST_WAIT = 120
/** Longer gaps are a hidden tab or a stall, not a slow GPU. */
const LONGEST_FRAME = 0.3

/**
 * Picks the resolution of the picture by watching how long frames take. Only the screen
 * changes, never the smoke grids, so nobody sees a restart.
 *
 * Going down is quick. Going up is a trial: after a calm stretch it tries one step more,
 * and if that turns out slow, the next trial has to wait twice as long.
 */
export class QualityControl {
  /** Multiplier for the pixel ratio, from 0.5 to 1. */
  scale = 1

  private slowFrames = 0
  private calmSeconds = 0
  private wait = FIRST_WAIT
  private trying = false

  /** `slowFrame` is in seconds: anything longer counts as slow. */
  constructor(private readonly slowFrame: number) {}

  /** Takes the length of the last frame in seconds. Returns true if `scale` changed. */
  update(elapsed: number): boolean {
    if (elapsed <= 0 || elapsed > LONGEST_FRAME) return false

    if (elapsed > this.slowFrame) {
      this.slowFrames += 1
      this.calmSeconds = 0
    }
    else {
      this.slowFrames = Math.max(0, this.slowFrames - 0.5)
      this.calmSeconds += elapsed
    }

    if (this.slowFrames > SLOW_FRAMES) return this.stepDown()
    if (this.calmSeconds > this.wait) return this.stepUp()
    return false
  }

  private stepDown(): boolean {
    if (this.trying) this.wait = Math.min(LONGEST_WAIT, this.wait * 2)
    return this.change(this.scale * STEP, false)
  }

  private stepUp(): boolean {
    return this.change(this.scale / STEP, true)
  }

  private change(next: number, trying: boolean): boolean {
    const before = this.scale
    this.scale = clamp(next, MIN_SCALE, 1)
    this.trying = trying && this.scale !== before
    this.slowFrames = 0
    this.calmSeconds = 0
    return this.scale !== before
  }
}
