<script setup lang="ts">
import { product, storyScenes } from '~/content/product'
import { LAST_SCENE, clockAt, textOpacity } from '~/utils/progress'

useHead({
  title: product.name,
  // Runs before the first paint: with WebGL2 the canvas paints the words, so hide the HTML ones.
  script: [{ innerHTML: 'if (window.WebGL2RenderingContext) document.documentElement.classList.add("smoke")' }],
})

const words = storyScenes.map(scene => scene.word)
const story = useTemplateRef('story')
const progress = useStoryProgress(story)
const reducedMotion = useReducedMotion()
const { size, count } = useBag()

const hasSmoke = ref(true)

function showPlainPage() {
  hasSmoke.value = false
  document.documentElement.classList.remove('smoke')
}
</script>

<template>
  <div>
    <!-- The key gives the new motion setting a new canvas and a new engine. -->
    <SmokeCanvas
      v-if="hasSmoke"
      :key="String(reducedMotion)"
      :name="product.name"
      :words="words"
      :progress="progress"
      :size="size"
      :puffs="count"
      :reduced-motion="reducedMotion"
      @fail="showPlainPage"
    />
    <SiteHeader
      :clock="clockAt(progress)"
      :bag-count="count"
    />
    <main
      ref="story"
      class="story"
    >
      <StorySection
        v-for="(scene, index) in storyScenes"
        :key="scene.id"
        :scene="scene"
        :level="index === 0 ? 'h1' : 'h2'"
        :opacity="textOpacity(progress, index)"
      />
      <BuySection :opacity="textOpacity(progress, LAST_SCENE)" />
    </main>
  </div>
</template>

<style scoped>
.story {
  position: relative;
  z-index: 2;
}
</style>
