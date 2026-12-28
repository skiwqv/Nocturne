<script setup lang="ts">
defineProps<{
  id: string
  label: string
  autocomplete: string
  type?: string
  error?: string
}>()
const value = defineModel<string>({ required: true })
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="value"
      :name="id"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      required
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : undefined"
    >
    <p
      v-if="error"
      :id="`${id}-error`"
      class="error"
    >
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
label {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
}

input {
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #f3eee999;
  border-radius: 0;
  background: #06050899;
  color: inherit;
  font: inherit;
}

input[aria-invalid='true'] {
  border-color: var(--accent);
}

.error {
  margin: 4px 0 0;
  color: var(--accent);
  font-size: 14px;
}
</style>
