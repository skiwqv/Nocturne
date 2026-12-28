<script setup lang="ts">
import { formatEuro } from '~/content/product'
import type { OrderErrors } from '~/utils/order'
import { checkOrder, emptyOrder, orderFields } from '~/utils/order'

const { lines, count, total, loaded, puffs, clear } = useBag()

const order = reactive(emptyOrder())
const errors = ref<OrderErrors>({})
/** First name of the buyer once the order is placed. */
const thanked = ref('')
const bottles = ref(0)
const page = useTemplateRef('page')
const form = useTemplateRef('form')

const title = computed(() => thanked.value ? 'Good night' : 'Checkout')

/**
 * There is no server: the order goes nowhere and is forgotten when the page closes.
 * A real shop would send `order` and `lines` from here.
 */
async function placeOrder() {
  errors.value = checkOrder(order)
  const firstWrong = orderFields.find(field => errors.value[field])
  if (firstWrong) {
    await nextTick()
    form.value?.querySelector<HTMLInputElement>(`#${firstWrong}`)?.focus()
    return
  }

  thanked.value = order.name.trim().split(/\s+/)[0] ?? ''
  bottles.value = count.value
  Object.assign(order, emptyOrder())
  clear()
  puffs.value += 1
  window.scrollTo(0, 0)
  await nextTick()
  page.value?.focusHeading()
}
</script>

<template>
  <ShopPage
    ref="page"
    :title="title"
  >
    <template v-if="thanked">
      <p class="lead">
        Thank you, {{ thanked }}. If this perfume were real,
        {{ bottles === 1 ? 'your bottle' : `your ${bottles} bottles` }} would already be on the way.
      </p>
      <NuxtLink
        class="action"
        to="/"
      ><span>Back to nine in the evening</span></NuxtLink>
    </template>

    <form
      v-else-if="loaded && count"
      ref="form"
      class="form"
      novalidate
      @submit.prevent="placeOrder"
    >
      <p class="lead">
        {{ lines.map(({ size, quantity }) => `${quantity} × ${size} ml`).join(', ') }}.
        <NuxtLink to="/bag">Change</NuxtLink>
      </p>
      <OrderField
        id="name"
        v-model="order.name"
        label="Full name"
        autocomplete="name"
        :error="errors.name"
      />
      <OrderField
        id="email"
        v-model="order.email"
        label="Email"
        type="email"
        autocomplete="email"
        :error="errors.email"
      />
      <OrderField
        id="address"
        v-model="order.address"
        label="Address"
        autocomplete="street-address"
        :error="errors.address"
      />
      <div class="pair">
        <OrderField
          id="city"
          v-model="order.city"
          label="City"
          autocomplete="address-level2"
          :error="errors.city"
        />
        <OrderField
          id="postcode"
          v-model="order.postcode"
          label="Postcode"
          autocomplete="postal-code"
          :error="errors.postcode"
        />
      </div>
      <OrderField
        id="country"
        v-model="order.country"
        label="Country"
        autocomplete="country-name"
        :error="errors.country"
      />
      <button
        class="action"
        type="submit"
      >
        <span>Place order</span>
        <span data-testid="total">{{ formatEuro(total) }}</span>
      </button>
      <p class="promise">
        This form is a demo. Nothing you type is sent, saved or charged.
      </p>
    </form>

    <template v-else-if="loaded">
      <p class="lead">
        Your bag is empty, so there is nothing to send.
      </p>
      <NuxtLink
        class="action"
        to="/#buy"
      ><span>Choose a size</span></NuxtLink>
    </template>
  </ShopPage>
</template>

<style scoped>
.form {
  display: grid;
  gap: 14px;
}

.lead {
  margin: 0 0 12px;
}

.lead a {
  color: inherit;
  text-underline-offset: 5px;
}

.pair {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 14px;
  align-items: start;
}

.promise {
  margin: 0;
  font-size: 14px;
}
</style>
