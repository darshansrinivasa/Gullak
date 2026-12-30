const ALLOWED_TAGS = new Set([
  'A',
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'BR',
  'P',
  'DIV',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'CODE',
  'PRE',
])

const ALLOWED_ATTRS = {
  A: new Set(['href', 'target', 'rel']),
}

function sanitizeHref(href) {
  const value = String(href ?? '').trim()
  if (!value) return ''
  // Allow http(s), mailto, and file paths via file:// (local-only usage).
  if (/^(https?:|mailto:|file:)/i.test(value)) return value
  return ''
}

export function sanitizeRichTextHtml(html) {
  const input = String(html ?? '').trim()
  if (!input) return ''
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return input
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(input, 'text/html')

  const walk = (node) => {
    const children = Array.from(node.childNodes)
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = /** @type {HTMLElement} */ (child)
        const tag = el.tagName

        if (!ALLOWED_TAGS.has(tag)) {
          // Replace with its children (preserve text content).
          el.replaceWith(...Array.from(el.childNodes))
          continue
        }

        // Strip event handlers and unknown attributes.
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase()
          if (name.startsWith('on')) {
            el.removeAttribute(attr.name)
            continue
          }
          const allowed = ALLOWED_ATTRS[tag]?.has(attr.name) ?? false
          if (!allowed) {
            el.removeAttribute(attr.name)
          }
        }

        if (tag === 'A') {
          const safeHref = sanitizeHref(el.getAttribute('href'))
          if (!safeHref) {
            el.replaceWith(...Array.from(el.childNodes))
            continue
          }
          el.setAttribute('href', safeHref)
          el.setAttribute('target', '_blank')
          el.setAttribute('rel', 'noreferrer')
        }

        walk(el)
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove()
      } else if (child.nodeType === Node.TEXT_NODE) {
        // keep
      } else {
        // remove unknown node types
        child.remove()
      }
    }
  }

  walk(doc.body)
  const out = doc.body.innerHTML.trim()
  return out
}

export function stripRichTextToPlainText(html) {
  const input = String(html ?? '').trim()
  if (!input) return ''
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return input
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const parser = new DOMParser()
  const doc = parser.parseFromString(input, 'text/html')
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
