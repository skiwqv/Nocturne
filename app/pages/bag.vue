<script setup lang="ts">
import { formatEuro, prices, product } from '~/content/product'
import { MAX_QUANTITY } from '~/utils/bag'

const { lines, count, total, loaded, setQuantity } = useBag()
const page = useTemplateRef('page')

/** The buttons of a removed line are gone, so the focus needs a new place. */
async function change(size: typeof lines.value[number]['size'], quantity: number) {
  setQuantity(size, quantity)
  if (quantity > 0) return
  await nextTick()
  page.value?.focusHeading()
}
</script>

<template>
  <ShopPage
    ref="page"
    title="Your bag"
  >
    <template v-if="loaded && count">
      <ul class="lines">
        <li
          v-for="{ size, quantity } in lines"
          :key="size"
          class="line"
        >
          <div>
            <p class="size">
              {{ size }} ml
            </p>
            <p class="kind">
              {{ product.kind }}
            </p>
          </div>
          <div
            class="quantity"
            role="group"
            :aria-label="`Quantity of ${size} ml`"
          >
            <button
              type="button"
              :aria-label="quantity > 1 ? `One ${size} ml less` : `Remove ${size} ml`"
              @click="change(size, quantity - 1)"
            >
              −
            </button>
            <output>{{ quantity }}</output>
            <button
              type="button"
              :aria-label="`One ${size} ml more`"
              :disabled="quantity >= MAX_QUANTITY"
              @click="change(size, quantity + 1)"
            >
              +
            </button>
          </div>
          <p class="sum">
            {{ formatEuro(prices[size] * quantity) }}
          </p>
        </li>
      </ul>
      <NuxtLink
        class="action"
        to="/checkout"
      >
        <span>Checkout</span>
        <span data-testid="total">{{ formatEuro(total) }}</span>
      </NuxtLink>
      <p class="more">
        <NuxtLink to="/#buy">Add another size</NuxtLink>
      </p>
    </template>
    <template v-else-if="loaded">
      <p class="empty">
        Nothing here yet. The night is still young.
      </p>
      <NuxtLink
        class="action"
        to="/#buy"
      ><span>Choose a size</span></NuxtLink>
    </template>
  </ShopPage>
</template>

<style scoped>
p {
  margin: 0;
}

.lines {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--line);
}

.line {
  display: grid;
  grid-template-columns: 1fr auto 72px;
  gap: 16px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);
}

.size {
  font: 500 26px/1.2 var(--serif);
}

.kind {
  font-size: 14px;
  opacity: 0.75;
}

.quantity {
  display: flex;
  align-items: center;
  border: 1px solid var(--line);
}

.quantity button {
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.quantity button:hover:enabled {
  background: #f3eee91f;
}

.quantity button:disabled {
  opacity: 0.4;
  cursor: default;
}

output {
  min-width: 24px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.sum {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.more {
  margin-top: 16px;
}

.more a {
  color: inherit;
  text-underline-offset: 5px;
}

.empty {
  margin-bottom: 26px;
}
</style>
