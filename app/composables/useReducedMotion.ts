/** True while the visitor asks the system for less motion. */
export function useReducedMotion() {
  const reduced = ref(false)
  let query: MediaQueryList | undefined

  function update() {
    reduced.value = query?.matches ?? false
  }

  onBeforeMount(() => {
    query = window.matchMedia('(prefers-reduced-motion: reduce)')
    query.addEventListener('change', update)
    update()
  })
  onBeforeUnmount(() => query?.removeEventListener('change', update))

  return reduced
}
