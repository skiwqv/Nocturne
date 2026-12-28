<script setup lang="ts">
import { product } from '~/content/product'

useHead({ title: product.name })
</script>

<template>
  <main>
    <h1>{{ product.name }}</h1>
  </main>
</template>
