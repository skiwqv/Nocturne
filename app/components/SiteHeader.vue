<script setup lang="ts">
import { product } from '~/content/product'

defineProps<{ clock: string, bagCount: number, fixed: boolean }>()
</script>

<template>
  <header
    class="header"
    :class="{ fixed }"
  >
    <NuxtLink
      class="logo"
      to="/#top"
    >{{ product.name }}</NuxtLink>
    <span
      class="clock"
      aria-hidden="true"
    >{{ clock }}</span>
    <nav
      class="links"
      aria-label="Main"
    >
      <NuxtLink
        class="notes"
        to="/#bergamot"
      >Notes</NuxtLink>
      <NuxtLink to="/#buy">Shop</NuxtLink>
      <NuxtLink to="/bag">Bag <span data-testid="bag-count">{{ bagCount }}</span></NuxtLink>
    </nav>
  </header>
</template>

<style scoped>
.header {
  position: absolute;
  z-index: 3;
  inset: 0 0 auto;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 22px var(--side);
}

/* The landing scrolls behind the header. Other pages scroll it away with the text. */
.fixed {
  position: fixed;
}

a {
  color: inherit;
  text-decoration: none;
  padding: 10px 0;
}

.logo {
  font: 500 21px/1 var(--serif);
  justify-self: start;
}

.clock {
  font-variant-numeric: tabular-nums;
}

.links {
  justify-self: end;
  display: flex;
  gap: 28px;
}

.links a:hover {
  text-decoration: underline;
  text-underline-offset: 5px;
}

@media (max-width: 760px) {
  .header {
    padding: 14px 20px;
  }

  .links {
    gap: 18px;
  }

  .notes {
    display: none;
  }
}
</style>
