import type { Size } from '~/content/product'
import { defaultSize, formatPrice, sizes } from '~/content/product'
import { MAX_QUANTITY, bagTotal, countBottles, emptyBag, limitQuantity, parseBag } from '~/utils/bag'

const STORAGE_KEY = 'nocturne-bag'

/**
 * The chosen size and the bag. `useState` shares them between all pages, and the browser
 * storage keeps the bag after a reload.
 */
export function useBag() {
  const size = useState<Size>('bag-size', () => defaultSize)
  const items = useState('bag-items', emptyBag)
  /** False until the saved bag is read. The server cannot know what is in it. */
  const loaded = useState('bag-loaded', () => false)
  const justAdded = useState('bag-just-added', () => false)
  const status = useState('bag-status', () => '')
  /** Grows by one every time the bottle should let out a puff. */
  const puffs = useState('puffs', () => 0)

  const count = computed(() => countBottles(items.value))
  const total = computed(() => bagTotal(items.value))
  const lines = computed(() => sizes
    .filter(option => items.value[option] > 0)
    .map(option => ({ size: option, quantity: items.value[option] })))
  const price = computed(() => formatPrice(size.value))
  const buttonLabel = computed(() => justAdded.value ? 'Add another' : 'Add to bag')

  function load() {
    try {
      items.value = parseBag(localStorage.getItem(STORAGE_KEY))
    }
    catch { /* storage is blocked: the bag lives until the page closes */ }
    loaded.value = true
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
    }
    catch { /* same here */ }
  }

  function selectSize(next: Size) {
    size.value = next
    justAdded.value = false
  }

  function setQuantity(option: Size, quantity: number) {
    items.value = { ...items.value, [option]: limitQuantity(quantity) }
    save()
  }

  function add() {
    if (items.value[size.value] >= MAX_QUANTITY) {
      status.value = `${MAX_QUANTITY} bottles of one size is the limit.`
      return
    }
    setQuantity(size.value, items.value[size.value] + 1)
    justAdded.value = true
    puffs.value += 1
    // The total makes every message different, so screen readers announce each one.
    status.value = `${size.value} ml is in your bag (${count.value} in total).`
  }

  function clear() {
    items.value = emptyBag()
    justAdded.value = false
    status.value = ''
    save()
  }

  return { size, count, total, lines, loaded, price, buttonLabel, status, puffs, load, selectSize, setQuantity, add, clear }
}
