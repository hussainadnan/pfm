'use client'

import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { NumberField, Panel, SelectField, Stat, TextField } from '@/components/kit'
import { positionValues, stockTotals } from '@/lib/calc'
import { compactKrw, fmt, pct } from '@/lib/format'
import { refreshFx } from '@/lib/live'
import { uid, updateData, useWealth } from '@/lib/store'
import type { Position } from '@/lib/types'
import { cn } from '@/lib/utils'

const emptyDraft: Omit<Position, 'id'> = { market: 'US', ticker: '', name: '', shares: 0, avgPrice: 0, price: 0 }

export function StocksSection() {
  const data = useWealth()
  const t = stockTotals(data)
  const [refreshing, setRefreshing] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const refreshAll = async () => {
    setRefreshing(true)
    setStatus(null)
    try {
      await refreshFx().catch(() => {})
      setStatus('Exchange rates updated. On GitHub Pages, edit stock prices manually; live quote lookup requires a separate quote service.')
    } catch {
      setStatus('Could not refresh quotes right now')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Stocks & ETFs"
        action={
          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing || data.stocks.length === 0}
            className="flex h-10 items-center gap-2 rounded-xl bg-muted px-3 text-sm font-medium disabled:opacity-50"
          >
            <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} aria-hidden />
            Refresh FX
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Total value" value={compactKrw(t.value)} tone="primary" />
          <Stat
            label="Profit / loss"
            value={compactKrw(t.pl)}
            sub={pct(t.plPct, 2)}
            tone={t.pl >= 0 ? 'primary' : 'debt'}
          />
        </div>
        {status && (
          <p role="status" className="text-xs text-muted-foreground">
            {status}
          </p>
        )}
      </Panel>

      <p className="px-1 text-xs text-muted-foreground">GitHub Pages is static hosting, so live stock quote search is not available here. Enter or update market prices manually below.</p>
      <AddPosition />

      {data.stocks.map((p) => (
        <PositionCard key={p.id} position={p} />
      ))}
    </div>
  )
}

function AddPosition() {
  const [draft, setDraft] = useState(emptyDraft)
  return (
    <Panel foldable title="Add a position">
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Market" value={draft.market} options={[{ value: 'US', label: 'US (USD)' }, { value: 'KR', label: 'Korea (KRW)' }]} onChange={(v) => setDraft({ ...draft, market: v })} />
        <TextField label="Ticker" value={draft.ticker} onChange={(v) => setDraft({ ...draft, ticker: v.toUpperCase() })} />
        <TextField label="Company / asset name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
        <NumberField label="Shares" value={draft.shares} onChange={(v) => setDraft({ ...draft, shares: v ?? 0 })} />
        <NumberField label="Avg price" suffix={draft.market === 'US' ? '$' : '₩'} value={draft.avgPrice} onChange={(v) => setDraft({ ...draft, avgPrice: v ?? 0 })} />
        <NumberField label="Current price" suffix={draft.market === 'US' ? '$' : '₩'} value={draft.price} onChange={(v) => setDraft({ ...draft, price: v ?? 0 })} />
      </div>
      <button type="button" disabled={!draft.ticker || draft.shares <= 0} onClick={() => { updateData((d) => ({ ...d, stocks: [...d.stocks, { ...draft, name: draft.name || draft.ticker, id: uid() }] })); setDraft(emptyDraft) }} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40">
        <Plus className="size-4" aria-hidden /> Add position
      </button>
    </Panel>
  )
}

function PositionCard({ position: p }: { position: Position }) {
  const data = useWealth()
  const v = positionValues(p, data.fx)
  const cur = p.market === 'US' ? 'USD' : 'KRW'
  const set = (patch: Partial<Position>) =>
    updateData((d) => ({ ...d, stocks: d.stocks.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) }))

  return (
    <Panel
      title={p.ticker}
      description={p.name}
      action={
        <button
          type="button"
          aria-label={`Delete ${p.ticker}`}
          onClick={() => updateData((d) => ({ ...d, stocks: d.stocks.filter((x) => x.id !== p.id) }))}
          className="flex size-10 items-center justify-center rounded-xl bg-muted text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Value" value={compactKrw(v.value)} sub={fmt(p.shares * p.price, cur)} />
        <Stat label="P/L" value={compactKrw(v.pl)} sub={pct(v.plPct, 2)} tone={v.pl >= 0 ? 'primary' : 'debt'} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Shares" value={p.shares} onChange={(x) => set({ shares: x ?? 0 })} />
        <NumberField label="Avg" value={p.avgPrice} onChange={(x) => set({ avgPrice: x ?? 0 })} />
        <NumberField label="Price" value={p.price} onChange={(x) => set({ price: x ?? 0 })} />
      </div>
    </Panel>
  )
}
