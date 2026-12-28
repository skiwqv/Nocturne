<script setup lang="ts">
import { product, storyScenes } from '~/content/product'
import { LAST_SCENE, textOpacity } from '~/utils/progress'

// Social networks need full addresses. The site address is known only when building for deploy.
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')

useSeoMeta({
  description: product.description,
  ogTitle: `${product.name}, ${product.kind}`,
  ogDescription: product.description,
  ogType: 'website',
  ogUrl: siteUrl ? `${siteUrl}/` : undefined,
  ogImage: `${siteUrl}/og.jpg`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: `A glass perfume bottle in blue and peach smoke, in front of the word ${product.name}`,
  twitterCard: 'summary_large_image',
})
useHead({
  title: product.name,
  link: siteUrl ? [{ rel: 'canonical', href: `${siteUrl}/` }] : [],
})

const story = useTemplateRef('story')
const progress = useScrollStory(story)
</script>

<template>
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
</template>

<style scoped>
.story {
  position: relative;
  z-index: 2;
}
</style>
