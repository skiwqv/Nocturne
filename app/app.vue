<script setup lang="ts">
import { product, storyScenes } from '~/content/product'
import { clockAt } from '~/utils/progress'

// With WebGL2 the canvas paints the words, so the HTML ones are hidden before the first paint.
// If the page scripts fail to load, nobody will paint them: then the plain page comes back.
const hideWordsBeforePaint = `if (window.WebGL2RenderingContext) {
  const { classList } = document.documentElement
  classList.add('smoke')
  addEventListener('error', ({ target }) => {
    if (target instanceof HTMLScriptElement) classList.remove('smoke')
  }, true)
}`

useHead({ script: [{ innerHTML: hideWordsBeforePaint }] })

const words = storyScenes.map(scene => scene.word)
const progress = useStoryProgress()
const reducedMotion = useReducedMotion()
const { size, count, puffs, load } = useBag()
const route = useRoute()
const isLanding = computed(() => route.path === '/')

const hasSmoke = ref(true)

function showPlainPage() {
  hasSmoke.value = false
  document.documentElement.classList.remove('smoke')
}

onMounted(load)
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <!-- One engine for all pages. The key gives a new motion setting a new canvas. -->
    <SmokeCanvas
      v-if="hasSmoke"
      :key="String(reducedMotion)"
      :class="{ quiet: !isLanding }"
      :name="product.name"
      :kind="product.kind"
      :words="words"
      :progress="progress"
      :size="size"
      :puffs="puffs"
      :reduced-motion="reducedMotion"
      @fail="showPlainPage"
    />
    <SiteHeader
      :clock="clockAt(progress)"
      :bag-count="count"
      :fixed="isLanding"
    />
    <NuxtPage />
  </div>
</template>
