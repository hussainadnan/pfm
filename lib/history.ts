import { netWorth } from './calc'
import { today } from './defaults'
import { updateData } from './store'
import type { HistoryPoint } from './types'

const MAX_POINTS = 1500

function merge(history: HistoryPoint[], point: HistoryPoint) {
  return [...history.filter((h) => h.date !== point.date), point]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_POINTS)
}

/** Keeps one snapshot per day; today's snapshot follows the live figures until the day ends. */
export function recordSnapshot() {
  updateData((d) => {
    const nw = netWorth(d)
    const point: HistoryPoint = {
      date: today(),
      net: Math.round(nw.net),
      assets: Math.round(nw.assets),
      loans: Math.round(nw.loans),
    }
    const last = d.history[d.history.length - 1]
    if (last && last.date === point.date && last.net === point.net && last.assets === point.assets && last.loans === point.loans) {
      return d
    }
    return { ...d, history: merge(d.history, point) }
  })
}

export function addHistoryPoint(date: string, netKrw: number) {
  updateData((d) => ({ ...d, history: merge(d.history, { date, net: Math.round(netKrw) }) }))
}

export function removeHistoryPoint(date: string) {
  updateData((d) => ({ ...d, history: d.history.filter((h) => h.date !== date) }))
}
