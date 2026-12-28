<script setup lang="ts">
import type { NuxtError } from '#app'
import { product } from '~/content/product'

const props = defineProps<{ error: NuxtError }>()

const message = computed(() => props.error.statusCode === 404 ? 'Page not found' : 'Something went wrong')
useHead({ title: () => `${message.value} | ${product.name}` })
</script>

<template>
  <main class="error">
    <h1>{{ message }}</h1>
    <a href="/">Back to {{ product.name }}</a>
  </main>
</template>

<style scoped>
.error {
  display: grid;
  place-content: center;
  gap: 18px;
  min-height: 100svh;
  padding: 20px;
}

h1 {
  margin: 0;
  font: 500 clamp(46px, 5.4vw, 82px)/1 var(--serif);
}

a {
  color: inherit;
  text-underline-offset: 5px;
}
</style>
