export function scrollIntoViewSmooth(element, options = {}) {
  element?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
    ...options,
  })
}
