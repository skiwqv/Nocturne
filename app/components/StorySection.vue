<script setup lang="ts">
import type { StoryScene } from '~/content/product'

defineProps<{ scene: StoryScene, level: 'h1' | 'h2', opacity: number }>()
</script>

<template>
  <section
    :id="scene.id"
    class="section"
  >
    <div
      class="panel"
      :style="{ '--opacity': opacity }"
    >
      <div class="text">
        <component
          :is="level"
          class="word"
        >
          {{ scene.word }}
        </component>
        <p>{{ scene.text }}</p>
        <p class="aside">
          {{ scene.aside }}
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section {
  height: 190vh;
  /* A link to a scene lands in the middle of it, where the word is whole. */
  scroll-margin-top: -45vh;
}

.section:first-child {
  scroll-margin-top: 0;
}

.panel {
  position: sticky;
  top: 0;
  display: flex;
  align-items: flex-end;
  height: 100vh;
  height: 100svh;
  padding: 0 var(--side) clamp(30px, 6vh, 60px);
}

.text {
  text-shadow: 0 0 22px #060508, 0 0 6px #060508b0;
}

p {
  max-width: 350px;
  margin: 0;
}

.aside {
  margin-top: 10px;
  opacity: 0.82;
}

/* Without WebGL the heading is the giant word. */
.word {
  margin: 0 0 8px;
  font: 400 clamp(60px, 14vw, 200px)/1.2 var(--serif);
}
</style>

<!-- `smoke` is on <html> while the canvas paints the words. -->
<style>
.smoke .panel {
  opacity: var(--opacity);
}

.smoke .word {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
