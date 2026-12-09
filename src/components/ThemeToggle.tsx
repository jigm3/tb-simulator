import { useEffect, useState } from 'react'
import { findStyle, styleFromSearch } from '../styles/registry.ts'

type Theme = 'dark' | 'light'

/**
 * Where the choice is remembered. A style pitch (?style=) keeps its own, so trying a
 * light-first pitch never changes the default style's theme.
 */
function storageKey(): string {
  const style = typeof window === 'undefined' ? null : styleFromSearch(window.location.search)
  return style ? `br-theme-${style}` : 'br-theme'
}

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  const stored = window.localStorage?.getItem(storageKey())
  if (stored === 'light' || stored === 'dark') return stored
  return findStyle(styleFromSearch(window.location.search))?.mode ?? 'dark'
}

/** Dark by default (the design direction) or the style pitch's own mode; remembers the reader's choice. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage?.setItem(storageKey(), theme)
    } catch {
      // storage may be unavailable; the toggle still works for this visit
    }
  }, [theme])

  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        {theme === 'dark' ? (
          <path
            fill="currentColor"
            d="M12 18a6 6 0 1 1 0-12 6 6 0 0 1 0 12Zm0-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM11 1h2v3h-2V1Zm0 19h2v3h-2v-3ZM3.5 4.9l1.4-1.4L7 5.6 5.6 7 3.5 4.9ZM17 18.4l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1ZM20 11h3v2h-3v-2ZM1 11h3v2H1v-2Zm16-5.4L19.1 3.5l1.4 1.4L18.4 7 17 5.6ZM3.5 19.1 5.6 17 7 18.4l-2.1 2.1-1.4-1.4Z"
          />
        ) : (
          <path fill="currentColor" d="M10 7a7 7 0 0 0 12 4.9v.1c0 5.5-4.5 10-10 10S2 17.5 2 12 6.5 2 12 2h.1A7 7 0 0 0 10 7Z" />
        )}
      </svg>
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  )
}
