'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { NumberField, Panel, Row, Segmented, SelectField, Stat, TextField, Toggle } from '@/components/kit'
import { PKR_NPC_PRESETS, USD_NPC_PRESETS } from '@/lib/defaults'
import { lotStatus, rdaProjection, rdaTotals, toKrw } from '@/lib/calc'
import { compactKrw, fmt, money } from '@/lib/format'
import { uid, updateData, useWealth } from '@/lib/store'
import type { RdaCalc, RdaLot } from '@/lib/types'

export function RdaSection() {
  const data = useWealth()
  const t = rdaTotals(data)

  return (
    <div className="flex flex-col gap-4">
      <Panel title="RDA portfolio" description="SBP Naya Pakistan Certificates, profit after withholding tax">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Portfolio value" value={compactKrw(t.value)} tone="primary" />
          <Stat label="Invested" value={compactKrw(t.invested)} />
          <Stat label="Profit / month" value={money(t.perMonth)} />
          <Stat label="Profit / year" value={compactKrw(t.perYear)} sub={`${money(t.perDay)} / day`} />
        </div>
      </Panel>

      <AddLot />
      <LotList />
      <Calculators />
    </div>
  )
}

function AddLot() {
  const [lot, setLot] = useState<Omit<RdaLot, 'id'>>({
    label: '',
    kind: 'USD',
    amount: 0,
    startDate: new Date().toISOString().slice(0, 10),
    rate: 7.25,
    wht: 10,
    compound: true,
  })
  const presets = lot.kind === 'USD' ? USD_NPC_PRESETS : PKR_NPC_PRESETS

  return (
    <Panel foldable title="Add an entry">
      <div className="grid grid-cols-2 gap-3">
        <TextField className="col-span-2" label="Label (optional)" value={lot.label} onChange={(v) => setLot({ ...lot, label: v })} />
        <SelectField
          label="Certificate"
          value={lot.kind}
          options={[
            { value: 'USD', label: 'USD NPC' },
            { value: 'PKR', label: 'PKR NPC' },
          ]}
          onChange={(v) => setLot({ ...lot, kind: v, rate: v === 'USD' ? 7.25 : 12.25 })}
        />
        <SelectField
          label="Tenor preset"
          value={String(lot.rate)}
          options={[
            ...presets.map((p) => ({ value: String(p.rate), label: `${p.label} · ${p.rate}%` })),
            ...(presets.some((p) => p.rate === lot.rate) ? [] : [{ value: String(lot.rate), label: `Custom · ${lot.rate}%` }]),
          ]}
          onChange={(v) => setLot({ ...lot, rate: Number(v) })}
        />
        <NumberField label="Amount" suffix={lot.kind} value={lot.amount} onChange={(v) => setLot({ ...lot, amount: v ?? 0 })} />
        <TextField label="Start date" type="date" value={lot.startDate} onChange={(v) => setLot({ ...lot, startDate: v })} />
        <NumberField label="Annual rate" suffix="%" value={lot.rate} onChange={(v) => setLot({ ...lot, rate: v ?? 0 })} />
        <NumberField label="WHT" suffix="%" value={lot.wht} onChange={(v) => setLot({ ...lot, wht: v ?? 0 })} />
        <div className="col-span-2">
          <Toggle label="Compound profit" checked={lot.compound} onChange={(v) => setLot({ ...lot, compound: v })} />
        </div>
      </div>
      <button
        type="button"
        disabled={lot.amount <= 0}
        onClick={() => {
          updateData((d) => ({ ...d, rda: { ...d.rda, lots: [...d.rda.lots, { ...lot, id: uid() }] } }))
          setLot({ ...lot, label: '', amount: 0 })
        }}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden />
        Add entry
      </button>
    </Panel>
  )
}

function LotList() {
  const data = useWealth()
  if (data.rda.lots.length === 0) return null
  return (
    <Panel foldable title="Entries">
      <ul className="flex flex-col gap-3">
        {data.rda.lots.map((lot) => {
          const s = lotStatus(lot)
          return (
            <li key={lot.id} className="flex flex-col gap-1 rounded-xl bg-muted p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{lot.label || `${lot.kind} NPC`}</span>
                  <span className="text-xs text-muted-foreground">
                    {lot.startDate} · {s.days} days · {lot.rate}% · {lot.compound ? 'compound' : 'simple'}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${lot.label || 'entry'}`}
                  onClick={() => updateData((d) => ({ ...d, rda: { ...d.rda, lots: d.rda.lots.filter((l) => l.id !== lot.id) } }))}
                  className="flex size-9 items-center justify-center rounded-lg text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
              <Row label="Principal" value={fmt(lot.amount, lot.kind)} />
              <Row label="Profit to date" value={fmt(s.profit, lot.kind)} tone="primary" />
              <Row label="Current value" value={`${fmt(s.value, lot.kind)} · ${compactKrw(toKrw(s.value, lot.kind, data.fx))}`} />
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Calculators() {
  const [kind, setKind] = useState<'usdCalc' | 'pkrCalc'>('usdCalc')
  const data = useWealth()
  const calc = data.rda[kind]
  const cur = kind === 'usdCalc' ? 'USD' : 'PKR'
  const presets = kind === 'usdCalc' ? USD_NPC_PRESETS : PKR_NPC_PRESETS
  const p = rdaProjection(calc)
  const set = (patch: Partial<RdaCalc>) =>
    updateData((d) => ({ ...d, rda: { ...d.rda, [kind]: { ...d.rda[kind], ...patch } } }))

  return (
    <Panel foldable title="Projection calculator">
      <Segmented
        label="Certificate type"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'usdCalc', label: 'USD NPC' },
          { value: 'pkrCalc', label: 'PKR NPC' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          className="col-span-2"
          label={kind === 'usdCalc' ? 'SBP rates (Mar 27, 2026)' : 'SBP rates (Jun 5, 2026)'}
          value={String(calc.rate)}
          options={[
            ...presets.map((x) => ({ value: String(x.rate), label: `${x.label} · ${x.rate}%` })),
            ...(presets.some((x) => x.rate === calc.rate) ? [] : [{ value: String(calc.rate), label: `Custom · ${calc.rate}%` }]),
          ]}
          onChange={(v) => set({ rate: Number(v) })}
        />
        <NumberField label="Current balance" suffix={cur} value={calc.balance} onChange={(v) => set({ balance: v ?? 0 })} />
        <NumberField label="Annual addition" suffix={cur} value={calc.annualAddition} onChange={(v) => set({ annualAddition: v ?? 0 })} />
        <NumberField label="Rate" suffix="%" value={calc.rate} onChange={(v) => set({ rate: v ?? 0 })} />
        <NumberField label="WHT" suffix="%" value={calc.wht} onChange={(v) => set({ wht: v ?? 0 })} />
        <NumberField
          label="Horizon"
          suffix="yrs"
          value={calc.years}
          onChange={(v) => set({ years: Math.max(1, Math.min(20, Math.round(v ?? 1))) })}
        />
        <div className="flex items-end">
          <div className="w-full">
            <Toggle label="Reinvest" checked={calc.reinvest} onChange={(v) => set({ reinvest: v })} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Est. maturity"
          value={fmt(p.maturity, cur)}
          sub={`≈ ${compactKrw(toKrw(p.maturity, cur, data.fx))}`}
          tone="primary"
        />
        <Stat label="Total profit" value={fmt(p.profit, cur)} sub={`on ${fmt(p.contributed, cur)} in`} />
      </div>
    </Panel>
  )
}
