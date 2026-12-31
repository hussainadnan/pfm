'use client'

import { useState } from 'react'
import { MultiLineChart } from '@/components/charts'
import { NumberField, Panel, Progress, Row, Segmented, Stat } from '@/components/kit'
import { goalPlan, netWorth, projectScenario } from '@/lib/calc'
import { compactKrw, money, pct } from '@/lib/format'
import { updateData, useWealth } from '@/lib/store'
import type { Scenario, ScenarioKey } from '@/lib/types'
import { cn } from '@/lib/utils'

const SCENARIOS: { value: ScenarioKey; label: string; color: string }[] = [
  { value: 'conservative', label: 'Conservative', color: 'var(--chart-2)' },
  { value: 'base', label: 'Base', color: 'var(--chart-1)' },
  { value: 'optimistic', label: 'Optimistic', color: 'var(--chart-3)' },
]

export function PlanSection() {
  const [tab, setTab] = useState<'goal' | 'forecast'>('goal')
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Plan sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'goal', label: 'Savings goal' },
          { value: 'forecast', label: '20-yr forecast' },
        ]}
      />
      {tab === 'goal' ? <Goal /> : <Forecast />}
    </div>
  )
}

function Goal() {
  const data = useWealth()
  const net = netWorth(data).net
  const g = goalPlan(data, net)
  const set = (patch: Partial<typeof data.goal>) => updateData((d) => ({ ...d, goal: { ...d.goal, ...patch } }))

  return (
    <>
      <Panel foldable title="Target">
        <div className="grid grid-cols-2 gap-3">
          <NumberField className="col-span-2" label="Target amount (₩)" value={data.goal.target} onChange={(v) => set({ target: v ?? 0 })} />
          <NumberField label="Target year" value={data.goal.year} onChange={(v) => set({ year: Math.round(v ?? new Date().getFullYear()) })} />
          <NumberField label="Expected return" suffix="%" value={data.goal.returnPct} onChange={(v) => set({ returnPct: v ?? 0 })} />
        </div>
      </Panel>

      <Panel
        title="Progress"
        action={
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-semibold',
              g.onTrack ? 'bg-primary text-primary-foreground' : 'bg-debt text-debt-foreground',
            )}
          >
            {g.onTrack ? 'On track' : 'Shortfall'}
          </span>
        }
      >
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span className="font-mono tabular-nums">{compactKrw(net)}</span>
            <span className="font-mono text-muted-foreground tabular-nums">{compactKrw(data.goal.target)}</span>
          </div>
          <Progress value={g.progress} label="Goal progress" />
          <span className="text-xs text-muted-foreground">
            {pct(g.progress * 100)} reached · {g.years} years left
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label={`Projected in ${data.goal.year}`} value={compactKrw(g.projected)} tone={g.onTrack ? 'primary' : 'debt'} />
          <Stat label="Required / month" value={compactKrw(g.required)} />
        </div>
        <div className="flex flex-col divide-y rounded-xl border px-3">
          <Row label="Current monthly surplus" value={money(data.cashflow.income - data.cashflow.expenses)} />
          <Row label="Extra needed / month" value={money(g.extraNeeded)} tone={g.extraNeeded > 0 ? 'debt' : 'primary'} />
        </div>
      </Panel>
    </>
  )
}

function Forecast() {
  const data = useWealth()
  const [key, setKey] = useState<ScenarioKey>('base')
  const s = data.scenarios[key]
  const set = (patch: Partial<Scenario>) =>
    updateData((d) => ({ ...d, scenarios: { ...d.scenarios, [key]: { ...d.scenarios[key], ...patch } } }))

  const proj = Object.fromEntries(SCENARIOS.map((x) => [x.value, projectScenario(data, data.scenarios[x.value])])) as Record<
    ScenarioKey,
    number[]
  >
  const rows = proj.base.map((_, year) => ({
    year,
    conservative: proj.conservative[year],
    base: proj.base[year],
    optimistic: proj.optimistic[year],
  }))

  return (
    <>
      <Panel title="Net worth trajectories">
        <MultiLineChart data={rows} height={240} series={SCENARIOS.map((x) => ({ key: x.value, label: x.label, color: x.color }))} />
      </Panel>

      <Panel foldable title="Scenario assumptions">
        <Segmented label="Scenario" value={key} onChange={setKey} options={SCENARIOS} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Stocks return" suffix="%/yr" value={s.stocksReturn} onChange={(v) => set({ stocksReturn: v ?? 0 })} />
          <NumberField label="PKR depreciation" suffix="%/yr" value={s.pkrDep} onChange={(v) => set({ pkrDep: v ?? 0 })} />
          <NumberField label="USD vs KRW" suffix="%/yr" value={s.usdChange} onChange={(v) => set({ usdChange: v ?? 0 })} />
          <NumberField label="Surplus invested / yr" value={s.surplusInvested} onChange={(v) => set({ surplusInvested: v ?? 0 })} />
        </div>
      </Panel>

      <Panel foldable title="Year by year">
        <div className="no-scrollbar max-h-96 overflow-auto rounded-xl border">
          <table className="w-full text-right text-sm">
            <caption className="sr-only">Projected net worth by year for each scenario</caption>
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  Yr
                </th>
                {SCENARIOS.map((x) => (
                  <th key={x.value} scope="col" className="px-3 py-2 font-medium">
                    {x.label.slice(0, 4)}.
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((r) => (
                <tr key={r.year} className="border-t">
                  <th scope="row" className="px-3 py-2 text-left font-medium">
                    {r.year}
                  </th>
                  <td className="px-3 py-2">{compactKrw(r.conservative)}</td>
                  <td className="px-3 py-2 text-primary">{compactKrw(r.base)}</td>
                  <td className="px-3 py-2">{compactKrw(r.optimistic)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}
