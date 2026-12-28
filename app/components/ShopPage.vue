<script setup lang="ts">
import { product } from '~/content/product'

/** The frame of the bag and the checkout: the bottle on the left, the content on the right. */
const props = defineProps<{ title: string }>()

useHead({ title: () => `${props.title} | ${product.name}` })
// These pages are different for everyone, so search engines have nothing to show.
useSeoMeta({ robots: 'noindex' })
useShopStory()

const heading = useTemplateRef('heading')
defineExpose({ focusHeading: () => heading.value?.focus() })
</script>

<template>
  <main class="page">
    <div class="content">
      <h1
        ref="heading"
        class="title"
        tabindex="-1"
      >
        {{ title }}
      </h1>
      <slot />
      <p class="note">
        {{ product.disclaimer }}
      </p>
    </div>
  </main>
</template>

<style scoped>
.page {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 100vh;
  min-height: 100svh;
  padding: 100px var(--side) 48px;
}

.content {
  width: min(440px, 100%);
  margin-right: clamp(0px, 7vw, 120px);
}

.title {
  margin-bottom: 26px;
  outline: none;
}

.note {
  margin: 16px 0 0;
  font-size: 14px;
  opacity: 0.75;
}

@media (max-width: 760px) {
  .page {
    align-items: flex-start;
    padding: 96px 20px 40px;
  }

  .content {
    width: 100%;
    margin: 0;
  }
}
</style>
