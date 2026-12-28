import type { Size } from '~/content/product'
import { defaultSize, formatPrice } from '~/content/product'

/**
 * The chosen size and the bag counter. `useState` lets the header and the form share
 * them. Nothing is stored, so a reload empties the bag.
 */
export function useBag() {
  const size = useState<Size>('bag-size', () => defaultSize)
  const count = useState('bag-count', () => 0)
  const justAdded = useState('bag-just-added', () => false)
  const status = useState('bag-status', () => '')

  const price = computed(() => formatPrice(size.value))
  const buttonLabel = computed(() => justAdded.value ? 'Add another' : 'Add to bag')

  function selectSize(next: Size) {
    size.value = next
    justAdded.value = false
  }

  function add() {
    count.value += 1
    justAdded.value = true
    // The total makes every message different, so screen readers announce each one.
    const total = count.value > 1 ? ` ${count.value} bottles in total.` : ''
    status.value = `${size.value} ml is in your bag.${total}`
  }

  return { size, count, price, buttonLabel, status, selectSize, add }
}
