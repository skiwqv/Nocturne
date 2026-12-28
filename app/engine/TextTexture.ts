import { CanvasTexture } from './gl/CanvasTexture'
import type { BottleSize, Viewport } from './story'

const SERIF = '"Bodoni Moda", Didot, "Bodoni 72", serif'
const SANS = '"Hanken Grotesk", system-ui, sans-serif'
const MAX_WORD_WIDTH = 2048
/** Extra line around the letters, in pixels of a 1280 wide screen. */
const HAIRLINE = 0.7
const LABEL_SIZE = 1024

/** Wait for these before drawing text, or the canvas gets a fallback font. */
export function loadFonts(): Promise<unknown> {
  return Promise.all([
    document.fonts.load(`400 100px ${SERIF}`),
    document.fonts.load(`500 100px ${SERIF}`),
    document.fonts.load(`500 30px ${SANS}`),
  ])
}

/** White text on black: the shaders read the brightness as "ink". */
class TextTexture {
  protected readonly canvas = document.createElement('canvas')
  protected readonly context: CanvasRenderingContext2D
  private readonly target: CanvasTexture

  constructor(gl: WebGL2RenderingContext) {
    const context = this.canvas.getContext('2d')
    if (!context) throw new Error('2D canvas is not available')
    this.context = context
    this.target = new CanvasTexture(gl)
  }

  get texture(): WebGLTexture {
    return this.target.texture
  }

  destroy(): void {
    this.target.destroy()
  }

  protected begin(width: number, height: number): void {
    const { canvas, context } = this
    canvas.width = width
    canvas.height = height
    context.fillStyle = '#000'
    context.fillRect(0, 0, width, height)
    context.fillStyle = '#fff'
    context.textAlign = 'center'
    context.textBaseline = 'alphabetic'
  }

  protected upload(): void {
    this.target.upload(this.canvas)
  }
}

/** The giant word behind the bottle. */
export class WordTexture extends TextTexture {
  draw(word: string, screenWidth: number, { aspect, phone }: Viewport): void {
    const width = Math.max(1, Math.min(MAX_WORD_WIDTH, screenWidth))
    const height = Math.max(1, Math.round(width / aspect))
    this.begin(width, height)

    const { context } = this
    context.letterSpacing = '-0.025em'
    context.font = `400 100px ${SERIF}`
    const widthAt100 = context.measureText(word).width || 1
    const fontSize = Math.min(100 * width * (phone ? 0.9 : 0.92) / widthAt100, height * 0.5)
    context.font = `400 ${fontSize}px ${SERIF}`
    // On a phone the word is near the top, on a desktop in the middle.
    const baseline = phone ? height * 0.2 + fontSize * 0.36 : height * 0.5 + fontSize * 0.3
    context.fillText(word, width / 2, baseline)
    // The serifs are thinner than a pixel and vanish on Windows. A hairline keeps them.
    context.strokeStyle = '#fff'
    context.lineJoin = 'round'
    context.lineWidth = HAIRLINE * Math.max(1, width / 1280)
    context.strokeText(word, width / 2, baseline)
    this.upload()
  }
}

/** What is printed on the glass. */
export class LabelTexture extends TextTexture {
  draw(name: string, kind: string, size: BottleSize): void {
    const centre = LABEL_SIZE / 2
    this.begin(LABEL_SIZE, LABEL_SIZE)
    const { context } = this
    context.font = `500 122px ${SERIF}`
    context.fillText(name, centre, 560, LABEL_SIZE * 0.85)
    context.font = `500 38px ${SANS}`
    context.fillText(kind, centre, 640)
    context.fillText(`${size} ml`, centre, 880)
    this.upload()
  }
}
