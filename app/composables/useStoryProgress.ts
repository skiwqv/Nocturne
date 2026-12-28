import type { Ref } from 'vue'
import { LAST_SCENE, progressFromScroll } from '~/utils/progress'

/** Follows the scroll and returns the story position, from 0 to 4. */
export function useStoryProgress(story: Readonly<Ref<HTMLElement | null>>) {
  const progress = ref(0)

  function update() {
    if (!story.value) return
    const sectionHeight = story.value.offsetHeight / (LAST_SCENE + 1)
    progress.value = progressFromScroll(window.scrollY, sectionHeight, window.innerHeight)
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

  return progress
}
