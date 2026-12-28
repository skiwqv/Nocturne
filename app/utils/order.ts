export const orderFields = ['name', 'email', 'address', 'city', 'postcode', 'country'] as const

export type OrderField = typeof orderFields[number]
export type Order = Record<OrderField, string>
export type OrderErrors = Partial<Record<OrderField, string>>

const MISSING: Order = {
  name: 'Enter your name',
  email: 'Enter your email',
  address: 'Enter your street and house number',
  city: 'Enter your city',
  postcode: 'Enter your postcode',
  country: 'Enter your country',
}

export function emptyOrder(): Order {
  return { name: '', email: '', address: '', city: '', postcode: '', country: '' }
}

/** Returns a message for every field that needs fixing. An empty object means all is well. */
export function checkOrder(order: Order): OrderErrors {
  const errors: OrderErrors = {}
  for (const field of orderFields) {
    if (!order[field].trim()) errors[field] = MISSING[field]
  }
  // Only a real letter can prove an address, so this catches just the obvious typos.
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email.trim())) {
    errors.email = 'Enter an email like name@example.com'
  }
  return errors
}
