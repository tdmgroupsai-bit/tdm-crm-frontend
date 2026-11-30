import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'tdm-theme'
/** Mirrors the page canvas in index.css, so the phone's browser bar matches. */
const THEME_COLOR: Record<Theme, string> = { light: '#f1f9f8', dark: '#0b1617' }

const listeners = new Set<() => void>()

function readStored(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

let current: Theme = readStored()

function apply(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

function emit() {
  listeners.forEach((l) => l())
}

export function setTheme(theme: Theme) {
  current = theme
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Storage can be blocked (private mode); the choice then lasts for this visit only.
  }
  apply(theme)
  emit()
}

export function toggleTheme() {
  setTheme(current === 'dark' ? 'light' : 'dark')
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Keep several open tabs in step.
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY) return
  current = readStored()
  apply(current)
  emit()
})

// index.html applies the saved theme before first paint; this keeps the meta tag in sync.
apply(current)

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => current, () => 'light')
}
