import { findStyle, styleCss } from './registry.ts'

// Kept apart from registry.ts so node-side scripts can import the style list without DOM types.

/** Applies a style to the page: sets data-style on <html> and injects its CSS once. */
export function applyStyle(name: string | null, doc: Document = document): void {
  const s = findStyle(name)
  const root = doc.documentElement
  if (!s) {
    delete root.dataset.style
    return
  }
  root.dataset.style = s.name
  const id = `style-pitch-${s.name}`
  if (!doc.getElementById(id)) {
    const el = doc.createElement('style')
    el.id = id
    el.textContent = styleCss(s, `:root[data-style='${s.name}']`)
    doc.head.appendChild(el)
  }
}
