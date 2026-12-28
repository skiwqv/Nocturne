<script setup lang="ts">
import { buyScene, product } from '~/content/product'

defineProps<{ opacity: number }>()
const emit = defineEmits<{ added: [] }>()

const { size, price, buttonLabel, status, selectSize, add } = useBag()
const section = useTemplateRef('section')

function submit() {
  add()
  emit('added')
}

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
        @submit.prevent="submit"
      >
        <h2>{{ buyScene.title }}</h2>
        <p class="lead">
          {{ buyScene.text }}
        </p>
        <SizePicker
          :model-value="size"
          @update:model-value="selectSize"
        />
        <button
          class="add"
          type="submit"
        >
          <span>{{ buttonLabel }}</span>
          <span data-testid="price">{{ price }}</span>
        </button>
        <p class="note">
          {{ product.disclaimer }}
        </p>
        <p
          class="note status"
          role="status"
        >
          {{ status }}
        </p>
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

h2 {
  margin: 0 0 18px;
  font: 500 clamp(46px, 5.4vw, 82px)/0.98 var(--serif);
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.lead {
  max-width: 34ch;
  margin: 0 0 26px;
}

.add {
  display: flex;
  justify-content: space-between;
  width: 100%;
  margin-top: 14px;
  padding: 17px 20px;
  border: 0;
  background: var(--accent);
  color: var(--accent-ink);
  font: 500 17px/1.3 var(--sans);
  cursor: pointer;
  transition: background 0.25s;
}

.add:hover {
  background: #ffc6a9;
}

.note {
  margin: 16px 0 0;
  font-size: 14px;
  opacity: 0.75;
}

/* Hangs below the form, so the form does not jump when the message appears. */
.status {
  position: absolute;
  top: 100%;
  margin: 0;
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

  h2 {
    margin-bottom: 10px;
    font-size: 44px;
  }

  .lead {
    margin-bottom: 16px;
  }
}
</style>
