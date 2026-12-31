import type { Currency } from './types'

export const SYMBOL: Record<Currency, string> = { KRW: '₩', USD: '$', PKR: 'Rs ' }

type DisplayContext = { currency: Currency; usdKrw: number; pkrKrw: number }

let display: DisplayContext = { currency: 'KRW', usdKrw: 1335.41, pkrKrw: 4.83 }

/** Set once per render pass by the app shell so every formatter below uses the selected currency. */
export function setDisplayContext(next: DisplayContext) {
  display = next
}

export function displayCurrency() {
  return display.currency
}

export function fromKrw(krw: number, currency: Currency = display.currency) {
  if (currency === 'USD') return display.usdKrw > 0 ? krw / display.usdKrw : 0
  if (currency === 'PKR') return display.pkrKrw > 0 ? krw / display.pkrKrw : 0
  return krw
}

export function fmt(value: number, currency: Currency = 'KRW', digits?: number) {
  const d = digits ?? (currency === 'USD' ? 2 : 0)
  const n = Number.isFinite(value) ? value : 0
  const sign = n < 0 ? '−' : ''
  return `${sign}${SYMBOL[currency]}${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })}`
}

/** Full-precision amount: takes a KRW value and shows it in the selected display currency. */
export function money(krw: number) {
  return fmt(fromKrw(krw), display.currency)
}

/** Compact amount: takes a KRW value and shows it in the selected display currency. */
export function compactKrw(krw: number) {
  const c = display.currency
  const n = fromKrw(Number.isFinite(krw) ? krw : 0)
  const abs = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  const sym = SYMBOL[c]
  if (abs >= 1e9) return `${sign}${sym}${(abs / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(c === 'USD' ? 2 : 1)}M`
  if (abs >= 1e4) return `${sign}${sym}${(abs / 1e3).toFixed(c === 'USD' ? 1 : 0)}K`
  return `${sign}${sym}${abs.toLocaleString('en-US', { maximumFractionDigits: c === 'USD' ? 2 : 0 })}`
}

export function pct(value: number, digits = 1) {
  return `${(Number.isFinite(value) ? value : 0).toFixed(digits)}%`
}
