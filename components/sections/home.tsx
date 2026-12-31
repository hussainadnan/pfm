'use client'

import { CHART_COLORS, DonutChart, HistoryChart, MultiLineChart } from '@/components/charts'
import { NumberField, Panel, Stat } from '@/components/kit'
import { loanTotals, netWorth, projectScenario } from '@/lib/calc'
import { compactKrw, money, pct } from '@/lib/format'
import { updateData, useWealth } from '@/lib/store'
import { recordSnapshot } from '@/lib/history'
import { useEffect } from 'react'

export function HomeSection({ onOpenLoans }: { onOpenLoans: () => void }) {
  const data = useWealth()
  const nw = netWorth(data)
  useEffect(() => { recordSnapshot() }, [nw.net])
  const loans = loanTotals(data)
  const surplus = data.cashflow.income - data.cashflow.expenses
  const savingsRate = data.cashflow.income > 0 ? (surplus / data.cashflow.income) * 100 : 0
  const projection = projectScenario(data, data.scenarios.base).map((v, year) => ({ year, net: v }))

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium opacity-80">Net worth</span>
          <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums">{money(nw.net)}</span>
          <span className="text-sm opacity-80">{compactKrw(nw.net)}</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-primary-foreground/20 pt-4 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-75">Gross assets</dt>
            <dd className="font-mono font-medium tabular-nums">{compactKrw(nw.assets)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-75">Total loans</dt>
            <dd className="font-mono font-medium tabular-nums">{compactKrw(nw.loans)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-75">USD / KRW</dt>
            <dd className="font-mono font-medium tabular-nums">{data.fx.usdKrw.toLocaleString('en-US')}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-75">PKR / KRW</dt>
            <dd className="font-mono font-medium tabular-nums">{data.fx.pkrKrw.toLocaleString('en-US')}</dd>
          </div>
        </dl>
      </section>

      {data.loans.length > 0 && (
        <button
          type="button"
          onClick={onOpenLoans}
          className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 text-left"
        >
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-muted-foreground">Loan interest you pay</span>
            <span className="font-mono text-xl font-semibold text-debt tabular-nums">
              {money(loans.monthlyInterest)}
              <span className="text-sm font-normal text-muted-foreground"> / month</span>
            </span>
          </div>
          <span className="text-right text-xs text-muted-foreground">
            {pct(loans.weightedRate, 2)} avg rate
            <br />
            {compactKrw(loans.annualInterest)} / yr
          </span>
        </button>
      )}

      <Panel title="Net worth history" description="Daily snapshots stored on this device.">
        <HistoryChart data={data.history} />
        <p className="text-xs text-muted-foreground">{data.history.length} daily snapshot{data.history.length === 1 ? "" : "s"} recorded</p>
      </Panel>

      <Panel foldable title="Monthly cash flow">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Income (₩)"
            value={data.cashflow.income}
            onChange={(v) => updateData((d) => ({ ...d, cashflow: { ...d.cashflow, income: v ?? 0 } }))}
          />
          <NumberField
            label="Expenses (₩)"
            value={data.cashflow.expenses}
            onChange={(v) => updateData((d) => ({ ...d, cashflow: { ...d.cashflow, expenses: v ?? 0 } }))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Monthly surplus" value={money(surplus)} tone={surplus >= 0 ? 'primary' : 'debt'} />
          <Stat label="Savings rate" value={pct(savingsRate)} />
        </div>
      </Panel>

      <Panel foldable title="Asset allocation">
        <DonutChart data={nw.buckets} />
        <ul className="flex flex-col">
          {nw.buckets.map((b, i) => (
            <li key={b.key} className="flex items-center justify-between gap-3 border-t py-2 text-sm first:border-t-0">
              <span className="flex items-center gap-2">
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: CHART_COLORS[i] }} />
                {b.label}
              </span>
              <span className="font-mono tabular-nums">
                {compactKrw(b.value)}
                <span className="ml-2 text-muted-foreground">{nw.assets > 0 ? pct((b.value / nw.assets) * 100, 0) : '0%'}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title="20-year projection"
        description="Base scenario"
        action={
          <span className="rounded-full bg-muted px-2.5 py-1 font-mono text-xs font-medium tabular-nums">
            Y20 {compactKrw(projection[20]?.net ?? 0)}
          </span>
        }
      >
        <MultiLineChart data={projection} series={[{ key: 'net', label: 'Net worth', color: 'var(--chart-1)' }]} />
      </Panel>
    </div>
  )
}
