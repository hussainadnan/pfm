'use client'

import { updateData } from './store'

export async function refreshFx() {
  const res = await fetch('https://open.er-api.com/v6/latest/USD')
  if (!res.ok) throw new Error('FX unavailable')
  const json = (await res.json()) as { rates?: Record<string, number> }
  const krw = json.rates?.KRW
  const pkr = json.rates?.PKR
  if (!krw || !pkr) throw new Error('FX unavailable')
  updateData((d) => ({
    ...d,
    fx: { usdKrw: Math.round(krw * 100) / 100, pkrKrw: Math.round((krw / pkr) * 1000) / 1000, updatedAt: new Date().toISOString() },
  }))
}

export async function refreshQuotes(_symbols: string[]) {
  throw new Error('Live stock quotes are not available on static GitHub Pages hosting. Edit prices manually or connect a quote service.')
}
