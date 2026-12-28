import type { Ref } from 'vue'
import { LAST_SCENE, progressFromScroll } from '~/utils/progress'
import { smoothstep } from '~/engine/math'

const TRAVEL_MS = 1200

/** Where the story is now, from 0 to 4. Shared by the header, the smoke and all pages. */
export function useStoryProgress() {
  // The landing opens in the first scene, every other page in the last one.
  const route = useRoute()
  return useState<number>('story-progress', () => route.path === '/' ? 0 : LAST_SCENE)
}

/** On the landing the story follows the scroll. */
export function useScrollStory(story: Readonly<Ref<HTMLElement | null>>) {
  const target = ref(0)

  function update() {
    if (!story.value) return
    const sectionHeight = story.value.offsetHeight / (LAST_SCENE + 1)
    target.value = progressFromScroll(window.scrollY, sectionHeight, window.innerHeight)
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
  })

  return travelTo(target)
}

/** The shop pages stay in the last scene. */
export function useShopStory() {
  return travelTo(ref(LAST_SCENE))
}

/**
 * Keeps the shared progress equal to `target`. When a visitor comes from another page, the
 * night rolls to the new place instead of jumping there.
 */
function travelTo(target: Readonly<Ref<number>>) {
  const progress = useStoryProgress()
  const reducedMotion = useReducedMotion()
  const firstPage = import.meta.server || useNuxtApp().isHydrating
  let distance = 0
  let startedAt = 0
  let request = 0

  function follow() {
    const left = distance ? 1 - smoothstep(0, TRAVEL_MS, performance.now() - startedAt) : 0
    progress.value = target.value + distance * left
    if (left > 0) request = requestAnimationFrame(follow)
    else distance = 0
  }

  onMounted(() => {
    if (!firstPage && !reducedMotion.value) {
      distance = progress.value - target.value
      startedAt = performance.now()
    }
    follow()
  })
  onBeforeUnmount(() => cancelAnimationFrame(request))
  // While travelling, `follow` reads the target on every frame anyway.
  watch(target, () => {
    if (!distance) follow()
  })

  return progress
}
