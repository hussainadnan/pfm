import type { AccentId, WealthData } from './types'

export const ACCENTS: { id: AccentId; label: string; hue: number; chroma: number }[] = [
  { id: 'emerald', label: 'Emerald', hue: 170, chroma: 0.09 },
  { id: 'ocean', label: 'Ocean', hue: 235, chroma: 0.1 },
  { id: 'indigo', label: 'Indigo', hue: 275, chroma: 0.12 },
  { id: 'rose', label: 'Rose', hue: 5, chroma: 0.13 },
  { id: 'gold', label: 'Gold', hue: 95, chroma: 0.1 },
  { id: 'graphite', label: 'Graphite', hue: 250, chroma: 0.03 },
]

export function swatchColor(accent: (typeof ACCENTS)[number], mode: 'light' | 'dark') {
  return mode === 'dark'
    ? `oklch(0.72 ${accent.chroma + 0.01} ${accent.hue})`
    : `oklch(0.48 ${accent.chroma} ${accent.hue})`
}

function toHex(cssColor: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = cssColor
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export function applyTheme(data: Pick<WealthData, 'theme' | 'accent'>) {
  const root = document.documentElement
  root.classList.toggle('dark', data.theme === 'dark')
  root.dataset.accentLight = data.accent.light
  root.dataset.accentDark = data.accent.dark

  const background = getComputedStyle(root).getPropertyValue('--background').trim()
  const hex = background ? toHex(background) : null
  if (hex) {
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', hex))
  }
}
