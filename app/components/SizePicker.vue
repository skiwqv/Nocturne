<script setup lang="ts">
import type { Size } from '~/content/product'
import { sizes } from '~/content/product'

defineProps<{ modelValue: Size }>()
defineEmits<{ 'update:modelValue': [size: Size] }>()
</script>

<template>
  <fieldset class="sizes">
    <legend class="visually-hidden">
      Bottle size
    </legend>
    <label
      v-for="size in sizes"
      :key="size"
      class="size"
    >
      <input
        type="radio"
        name="size"
        :value="size"
        :checked="size === modelValue"
        @change="$emit('update:modelValue', size)"
      >
      <span>{{ size }} ml</span>
    </label>
  </fieldset>
</template>

<style scoped>
.sizes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0;
  padding: 0;
  border: 1px solid var(--line);
}

.size {
  position: relative;
  display: block;
  cursor: pointer;
}

.size + .size {
  border-left: 1px solid var(--line);
}

input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

span {
  display: block;
  padding: 14px 8px;
  text-align: center;
  transition: background 0.25s, color 0.25s;
}

.size:hover span {
  background: #f3eee91f;
}

input:checked + span {
  background: var(--ink);
  color: #0b080c;
}

input:focus-visible + span {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
</style>
