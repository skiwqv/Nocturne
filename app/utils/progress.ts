import { clamp, mix, smoothstep } from '~/engine/math'

/** The story runs from scene 0 to scene 4. */
export const LAST_SCENE = 4

/** Minutes after 21:00 at which each scene happens. */
const SCENE_MINUTES = [0, 10, 240, 600, 660] as const
const START_MINUTE = 21 * 60
const DAY = 24 * 60

/**
 * Turns the scroll position into one number from 0 to 4. A whole number means that
 * the section with that index sits exactly in the middle of its scroll.
 */
export function progressFromScroll(scrollY: number, sectionHeight: number, viewportHeight: number): number {
  if (sectionHeight <= 0) return 0
  return clamp((scrollY - (sectionHeight - viewportHeight) / 2) / sectionHeight, 0, LAST_SCENE)
}

/** Time of night for the header, as HH:MM. */
export function clockAt(progress: number): string {
  const scene = Math.min(LAST_SCENE - 1, Math.floor(progress))
  const from = SCENE_MINUTES[scene] ?? 0
  const to = SCENE_MINUTES[scene + 1] ?? from
  const minutes = (START_MINUTE + Math.round(mix(from, to, progress - scene))) % DAY
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

/** The text of a scene is solid near its scene and gone before the next one starts. */
export function textOpacity(progress: number, scene: number): number {
  return 1 - smoothstep(0.24, 0.42, Math.abs(progress - scene))
}
