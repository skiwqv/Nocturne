<script setup lang="ts">
import { product, storyScenes } from '~/content/product'
import { LAST_SCENE, clockAt, textOpacity } from '~/utils/progress'

// Social networks need full addresses. The site address is known only when building for deploy.
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
const title = `${product.name}, ${product.kind}`

useSeoMeta({
  description: product.description,
  ogTitle: title,
  ogDescription: product.description,
  ogType: 'website',
  ogUrl: siteUrl ? `${siteUrl}/` : undefined,
  ogImage: `${siteUrl}/og.jpg`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: `A glass perfume bottle in blue and peach smoke, in front of the word ${product.name}`,
  twitterCard: 'summary_large_image',
})
// With WebGL2 the canvas paints the words, so the HTML ones are hidden before the first paint.
// If the page scripts fail to load, nobody will paint them: then the plain page comes back.
const hideWordsBeforePaint = `if (window.WebGL2RenderingContext) {
  const { classList } = document.documentElement
  classList.add('smoke')
  addEventListener('error', ({ target }) => {
    if (target instanceof HTMLScriptElement) classList.remove('smoke')
  }, true)
}`

useHead({
  title: product.name,
  link: siteUrl ? [{ rel: 'canonical', href: `${siteUrl}/` }] : [],
  script: [{ innerHTML: hideWordsBeforePaint }],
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
      :kind="product.kind"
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
