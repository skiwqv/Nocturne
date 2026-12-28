<script setup lang="ts">
import { buyScene, product } from '~/content/product'

defineProps<{ opacity: number }>()

const { size, price, buttonLabel, status, selectSize, add } = useBag()
const section = useTemplateRef('section')

// The form is transparent until its scene. If the keyboard gets here first, scroll to it.
function showScene(event: FocusEvent) {
  const reachedByKeyboard = event.target instanceof Element && event.target.matches(':focus-visible')
  if (reachedByKeyboard) section.value?.scrollIntoView()
}
</script>

<template>
  <section
    :id="buyScene.id"
    ref="section"
    class="section"
    @focusin="showScene"
  >
    <div
      class="panel buy"
      :style="{ '--opacity': opacity }"
    >
      <form
        class="form"
        @submit.prevent="add"
      >
        <h2 class="title">
          {{ buyScene.title }}
        </h2>
        <p class="lead">
          {{ buyScene.text }}
        </p>
        <SizePicker
          :model-value="size"
          @update:model-value="selectSize"
        />
        <button
          class="action"
          type="submit"
        >
          <span>{{ buttonLabel }}</span>
          <span data-testid="price">{{ price }}</span>
        </button>
        <p class="note">
          {{ product.disclaimer }}
        </p>
        <div class="after">
          <span role="status">{{ status }}</span>
          <NuxtLink
            v-if="status"
            to="/bag"
          >View bag</NuxtLink>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.section {
  height: 190vh;
  scroll-margin-top: -45vh;
}

.panel {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  height: 100vh;
  height: 100svh;
  padding: 0 var(--side);
}

.form {
  position: relative;
  width: min(400px, 100%);
  margin-right: clamp(0px, 7vw, 120px);
}

.lead {
  max-width: 34ch;
  margin: 0 0 26px;
}

.note {
  margin: 16px 0 0;
  font-size: 14px;
  opacity: 0.75;
}

/* Hangs below the form, so the form does not jump when the message appears. */
.after {
  position: absolute;
  top: 100%;
  display: flex;
  gap: 8px;
  font-size: 14px;
  white-space: nowrap;
}

.after a {
  color: inherit;
  text-underline-offset: 3px;
}

@media (max-width: 760px) {
  .panel {
    align-items: flex-end;
    padding-bottom: 22px;
  }

  .form {
    width: 100%;
    margin: 0;
  }

  .lead {
    margin-bottom: 16px;
  }
}
</style>
