import { clamp, mix, smoothstep } from './math'

/**
 * The numbers of every scene and how they blend. No WebGL here: this file answers the
 * question "what should the picture be at story position 2.4?".
 *
 * Lengths are in screen heights. The screen is 1 high and `aspect` wide.
 */

export type BottleSize = 30 | 50 | 100

/** Half width, half height and half depth of the bottle, before scaling. */
export const BOTTLE_HALF_SIZE = { x: 0.62, y: 0.74, z: 0.3 } as const

export const SIZE_SCALE: Readonly<Record<BottleSize, number>> = { 30: 0.84, 50: 0.92, 100: 1.04 }

export const EMITTER_COUNT = 4
/** The last emitter always sits on the neck of the bottle. */
export const NECK_EMITTER = EMITTER_COUNT - 1

const LAST_SCENE = 4
const LAST_WORD = 3

interface Emitter {
  /** -1 is the left edge of the screen, 1 is the right one. Unused for the neck. */
  x: number
  /** 0 is the bottom, 1 is the top. Unused for the neck. */
  y: number
  radius: number
  amount: number
  forceX: number
  forceY: number
  /** How much of each smoke colour it gives. */
  dyeA: number
  dyeB: number
}

interface BottlePose {
  /** Offset from the centre of the screen. */
  x: number
  y: number
  scale: number
  yaw: number
}

interface Scene {
  smokeA: readonly number[]
  smokeB: readonly number[]
  liquid: readonly number[]
  /** Positive smoke rises, negative smoke sinks. */
  buoyancy: number
  curl: number
  fade: number
  bottle: BottlePose
  phoneBottle: BottlePose
  emitters: readonly Emitter[]
}

function color(hex: string): readonly number[] {
  return [1, 3, 5].map(start => (parseInt(hex.slice(start, start + 2), 16) / 255) ** 1.6)
}

function pose(x: number, y: number, scale: number, yaw: number): BottlePose {
  return { x, y, scale, yaw }
}

function emitter(
  x: number, y: number, radius: number, amount: number,
  forceX: number, forceY: number, dyeA: number, dyeB: number,
): Emitter {
  return { x, y, radius, amount, forceX, forceY, dyeA, dyeB }
}

export const scenes: readonly Scene[] = [
  { // 21:00, the name
    smokeA: color('#3f74ff'),
    smokeB: color('#ffa27c'),
    liquid: color('#ffc9a0'),
    buoyancy: 0.5,
    curl: 0.16,
    fade: 0.16,
    bottle: pose(0, -0.07, 0.27, -0.38),
    phoneBottle: pose(0, -0.1, 0.21, -0.38),
    emitters: [
      emitter(-0.62, 0, 0.1, 3.2, 0.6, 1.5, 1, 0.05),
      emitter(0.6, 0.02, 0.09, 2.8, -0.7, 1.4, 0.05, 1),
      emitter(-0.1, 0.1, 0.06, 1.2, 0.3, 1, 0.6, 0.4),
      emitter(0, 0, 0.03, 0, 0, 0, 1, 0),
    ],
  },
  { // 21:10, bergamot
    smokeA: color('#cfe81c'),
    smokeB: color('#ff9a1f'),
    liquid: color('#eef08a'),
    buoyancy: 0.75,
    curl: 0.26,
    fade: 0.3,
    bottle: pose(0.26, -0.12, 0.27, 0.42),
    phoneBottle: pose(0.03, -0.1, 0.2, 0.42),
    emitters: [
      emitter(-0.35, 0, 0.07, 2.2, 0.5, 2, 1, 0.1),
      emitter(0.75, 0.1, 0.06, 2, -1, 1.4, 0.2, 1),
      emitter(-0.8, 0.3, 0.05, 1.8, 1.6, 0.6, 1, 0.3),
      emitter(0, 0, 0.028, 9, -0.4, 4, 0.9, 0.4),
    ],
  },
  { // 01:00, smoke
    smokeA: color('#8ea6cf'),
    smokeB: color('#ff5a24'),
    liquid: color('#b9c8e6'),
    buoyancy: 0.42,
    curl: 0.1,
    fade: 0.13,
    bottle: pose(-0.02, -0.17, 0.24, -0.62),
    phoneBottle: pose(-0.03, -0.1, 0.2, -0.6),
    emitters: [
      emitter(-0.5, 0.02, 0.05, 3.6, 0.15, 1.7, 1, 0),
      emitter(0.55, 0, 0.05, 3.2, -0.15, 1.5, 1, 0.05),
      emitter(0.1, 0, 0.03, 2.2, 0, 1.4, 0.1, 1),
      emitter(0, 0, 0.022, 5, 0.2, 2, 0.8, 0.5),
    ],
  },
  { // 07:00, leather
    smokeA: color('#b0141c'),
    smokeB: color('#f58a45'),
    liquid: color('#e8703c'),
    buoyancy: -0.5,
    curl: 0.12,
    fade: 0.12,
    bottle: pose(0.33, -0.02, 0.4, 0.55),
    phoneBottle: pose(0.05, -0.07, 0.24, 0.5),
    emitters: [
      emitter(-0.5, 0.98, 0.14, 2.6, 0.4, -1, 1, 0.05),
      emitter(0.35, 1, 0.12, 2.2, -0.3, -1, 0.6, 0.5),
      emitter(0.9, 0.7, 0.08, 1.4, -1, -0.2, 0.1, 1),
      emitter(0, 0, 0.02, 3, -0.5, 1, 0.5, 0.6),
    ],
  },
  { // 08:00, the shop
    smokeA: color('#4a74e6'),
    smokeB: color('#ffa27c'),
    liquid: color('#ffc08e'),
    buoyancy: 0.3,
    curl: 0.14,
    fade: 0.16,
    bottle: pose(-0.3, -0.08, 0.31, -0.42),
    phoneBottle: pose(0, 0.2, 0.135, -0.4),
    emitters: [
      emitter(-0.8, 0, 0.1, 2.2, 1, 0.7, 1, 0.1),
      emitter(0.7, 0, 0.12, 1.8, -0.9, 0.6, 1, 0.2),
      emitter(-0.4, 0.02, 0.07, 2, 0.1, 1.2, 0.1, 1),
      emitter(0, 0, 0.02, 1, 0, 1.5, 0.2, 1),
    ],
  },
]

/** Everything the renderer needs to know about one moment. One object is reused forever. */
export interface StoryFrame {
  smokeA: Float32Array
  smokeB: Float32Array
  liquid: Float32Array
  buoyancy: number
  curl: number
  fade: number
  /** Position on the screen, from its lower left corner. */
  bottleX: number
  bottleY: number
  bottleScale: number
  bottleYaw: number
  capLift: number
  wordIndex: number
  wordVisibility: number
  /** How strongly the word is turning into smoke right now. */
  wordRelease: number
  shadeLeft: number
  shadeRight: number
  /** Height where the left shade starts, and where it is full. */
  shadeFrom: number
  shadeTo: number
  emitters: Emitter[]
}

export function createStoryFrame(): StoryFrame {
  return {
    smokeA: new Float32Array(3),
    smokeB: new Float32Array(3),
    liquid: new Float32Array(3),
    buoyancy: 0,
    curl: 0,
    fade: 0,
    bottleX: 0,
    bottleY: 0,
    bottleScale: 1,
    bottleYaw: 0,
    capLift: 0,
    wordIndex: 0,
    wordVisibility: 0,
    wordRelease: 0,
    shadeLeft: 0,
    shadeRight: 0,
    shadeFrom: 0,
    shadeTo: 0,
    emitters: Array.from({ length: EMITTER_COUNT }, () => emitter(0, 0, 0, 0, 0, 0, 0, 0)),
  }
}

export interface Viewport {
  aspect: number
  phone: boolean
}

/** Writes the state of the story at `progress` (0 to 4) into `frame`. */
export function blendStory(frame: StoryFrame, progress: number, viewport: Viewport, sizeScale: number): void {
  const position = clamp(progress, 0, LAST_SCENE)
  const index = Math.min(LAST_SCENE - 1, Math.floor(position))
  const from = scenes[index]
  const to = scenes[index + 1]
  if (!from || !to) return
  // Each scene holds still for a while, the change happens in between.
  const amount = smoothstep(0.22, 0.78, position - index)

  mixColor(frame.smokeA, from.smokeA, to.smokeA, amount)
  mixColor(frame.smokeB, from.smokeB, to.smokeB, amount)
  mixColor(frame.liquid, from.liquid, to.liquid, amount)
  frame.buoyancy = mix(from.buoyancy, to.buoyancy, amount)
  frame.curl = mix(from.curl, to.curl, amount)
  frame.fade = mix(from.fade, to.fade, amount)
  for (let i = 0; i < EMITTER_COUNT; i++) mixEmitter(frame.emitters[i], from.emitters[i], to.emitters[i], amount)

  blendBottle(frame, position, viewport, sizeScale, from, to, amount)
  blendWord(frame, position)

  // Darker smoke behind the text on the left, and behind the form on the right.
  const shop = smoothstep(3.3, 3.8, position)
  frame.shadeLeft = viewport.phone ? 0.88 : 0.88 * (1 - shop)
  frame.shadeRight = viewport.phone ? 0 : 0.78 * shop
  // On a phone the form is below the bottle and taller than the text of other scenes.
  frame.shadeFrom = viewport.phone ? mix(0.46, 0.52, shop) : 0.46
  frame.shadeTo = viewport.phone ? mix(0.02, 0.34, shop) : 0.02
}

function blendBottle(
  frame: StoryFrame, position: number, viewport: Viewport, sizeScale: number,
  from: Scene, to: Scene, amount: number,
): void {
  const { aspect, phone } = viewport
  const start = phone ? from.phoneBottle : from.bottle
  const end = phone ? to.phoneBottle : to.bottle
  // Narrow windows pull the bottle towards the centre.
  const spread = phone ? 1 : Math.min(1, aspect / 1.6)
  const shrink = !phone && aspect < 1.2 ? 0.85 : 1

  frame.bottleX = aspect / 2 + mix(start.x, end.x, amount) * spread
  frame.bottleY = 0.5 + mix(start.y, end.y, amount)
  // The chosen size shows only in the shop.
  frame.bottleScale = mix(start.scale, end.scale, amount) * shrink * mix(1, sizeScale, smoothstep(3.3, 3.9, position))
  frame.bottleYaw = mix(start.yaw, end.yaw, amount)
  frame.capLift = smoothstep(0.18, 0.8, position) * (1 - smoothstep(3.25, 3.8, position))
}

function blendWord(frame: StoryFrame, position: number): void {
  const nearest = Math.round(position)
  const hasWord = nearest <= LAST_WORD
  const visibility = hasWord ? 1 - smoothstep(0.2, 0.47, Math.abs(position - nearest)) : 0
  frame.wordIndex = Math.min(LAST_WORD, nearest)
  frame.wordVisibility = visibility
  // Nothing while the word is whole or gone, the most when it is half dissolved.
  frame.wordRelease = 2.6 * (1 - Math.abs(visibility * 2 - 1))
}

function mixColor(out: Float32Array, from: readonly number[], to: readonly number[], amount: number): void {
  for (let i = 0; i < 3; i++) out[i] = mix(from[i] ?? 0, to[i] ?? 0, amount)
}

function mixEmitter(out: Emitter | undefined, from: Emitter | undefined, to: Emitter | undefined, amount: number): void {
  if (!out || !from || !to) return
  out.x = mix(from.x, to.x, amount)
  out.y = mix(from.y, to.y, amount)
  out.radius = mix(from.radius, to.radius, amount)
  out.amount = mix(from.amount, to.amount, amount)
  out.forceX = mix(from.forceX, to.forceX, amount)
  out.forceY = mix(from.forceY, to.forceY, amount)
  out.dyeA = mix(from.dyeA, to.dyeA, amount)
  out.dyeB = mix(from.dyeB, to.dyeB, amount)
}
