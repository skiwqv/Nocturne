import { clamp } from './math'

/** Turns mouse and finger moves into a push for the smoke and a tilt for the bottle. */
export class Pointer {
  /** Position in screen heights, from the lower left corner. Starts far off the screen. */
  x = -9
  y = -9
  /** Collected since the last simulation step. */
  pushX = 0
  pushY = 0
  dye = 0
  /** -1 to 1 across the screen. */
  lookX = 0
  lookY = 0

  /** False until we know where the current move began, so there is no jump to push with. */
  private tracking = false

  constructor(private readonly canvas: HTMLCanvasElement) {}

  listen(): void {
    window.addEventListener('pointermove', this.onMove, { passive: true })
    window.addEventListener('pointerdown', this.onBreak, { passive: true })
    window.addEventListener('pointercancel', this.onBreak, { passive: true })
  }

  stop(): void {
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerdown', this.onBreak)
    window.removeEventListener('pointercancel', this.onBreak)
  }

  /** Call after the smoke has used the push. */
  clearPush(): void {
    this.pushX = 0
    this.pushY = 0
    this.dye = 0
  }

  private readonly onMove = (event: PointerEvent) => {
    const width = this.canvas.clientWidth || 1
    const height = this.canvas.clientHeight || 1
    const x = event.clientX / height
    const y = 1 - event.clientY / height
    if (this.tracking) {
      const dx = x - this.x
      const dy = y - this.y
      this.pushX = clamp(this.pushX + dx * 9, -2, 2)
      this.pushY = clamp(this.pushY + dy * 9, -2, 2)
      this.dye = Math.min(0.12, this.dye + Math.hypot(dx, dy) * 1.6)
    }
    this.tracking = true
    this.x = x
    this.y = y
    this.lookX = event.clientX / width * 2 - 1
    this.lookY = event.clientY / height * 2 - 1
  }

  /** A new touch starts somewhere else. The way there is not a move. */
  private readonly onBreak = () => {
    this.tracking = false
  }
}
