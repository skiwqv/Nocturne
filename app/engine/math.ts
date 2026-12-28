export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value))
}

export function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount
}

/** 0 before `from`, 1 after `to`, with soft ends in between. Same as in GLSL. */
export function smoothstep(from: number, to: number, value: number): number {
  const amount = clamp((value - from) / (to - from))
  return amount * amount * (3 - 2 * amount)
}
