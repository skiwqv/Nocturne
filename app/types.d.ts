/** Set in nuxt.config.ts. True only in the build that takes screenshots. */
declare const __SCREENSHOTS__: boolean

interface Window {
  /** Screenshot builds only: shows a scene after a fixed number of simulation steps. */
  __shot?: (progress: number, steps: number) => void
}
