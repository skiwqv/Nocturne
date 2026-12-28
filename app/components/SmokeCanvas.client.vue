<script setup lang="ts">
import type { BottleSize, SmokeEngine } from '~/engine/Engine'
import { createEngine } from '~/engine/Engine'

const props = defineProps<{
  name: string
  kind: string
  words: readonly string[]
  progress: number
  size: BottleSize
  /** Every time this number grows, the bottle lets out a puff. */
  puffs: number
  reducedMotion: boolean
}>()
const emit = defineEmits<{ fail: [] }>()

const canvas = useTemplateRef('canvas')
let engine: SmokeEngine | null = null

onMounted(async () => {
  // Nuxt swaps a placeholder for the real canvas one tick after a client-only component mounts.
  await nextTick()
  if (!canvas.value) return
  engine = createEngine(canvas.value, {
    name: props.name,
    kind: props.kind,
    words: props.words,
    reducedMotion: props.reducedMotion,
    onFail: () => emit('fail'),
  })
  if (!engine) {
    emit('fail')
    return
  }
  engine.setProgress(props.progress)
  engine.setBottleSize(props.size)
  if (__SCREENSHOTS__) installScreenshots()
})

function installScreenshots() {
  window.__shot = (progress, steps) => {
    // Scroll as well, so the text on the page matches the picture.
    const sectionHeight = window.innerHeight * 1.9
    window.scrollTo(0, progress * sectionHeight + (sectionHeight - window.innerHeight) / 2)
    engine?.renderStill?.(progress, steps)
  }
}

onBeforeUnmount(() => {
  engine?.destroy()
  engine = null
})

watch(() => props.progress, progress => engine?.setProgress(progress))
watch(() => props.size, size => engine?.setBottleSize(size))
watch(() => props.puffs, () => engine?.puff())
</script>

<template>
  <canvas
    ref="canvas"
    class="smoke-canvas"
    aria-hidden="true"
  />
</template>

<style scoped>
/* `lvh` is the screen without the address bar, so the canvas keeps its size when the bar hides. */
.smoke-canvas {
  position: fixed;
  top: 0;
  left: 0;
  display: block;
  width: 100%;
  height: 100vh;
  height: 100lvh;
  pointer-events: none;
}

/* On a phone the text of the shop pages lies right on the smoke, so the smoke steps back. */
@media (max-width: 760px) {
  .quiet {
    opacity: 0.3;
  }
}
</style>
