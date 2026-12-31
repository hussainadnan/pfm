'use client'

import { MultiLineChart } from '@/components/charts'
import { NumberField, Panel, Progress, Stat } from '@/components/kit'
import { stateLifeAt, stateLifeSummary, toKrw } from '@/lib/calc'
import { fmt, money, pct } from '@/lib/format'
import { updateData, useWealth } from '@/lib/store'
import type { WealthData } from '@/lib/types'

type SL = WealthData['stateLife']

function set(patch: Partial<SL>) {
  updateData((d) => ({ ...d, stateLife: { ...d.stateLife, ...patch } }))
}

const pkrCompact = (n: number) =>
  n >= 1e7 ? `Rs${(n / 1e7).toFixed(1)}cr` : n >= 1e5 ? `Rs${(n / 1e5).toFixed(0)}L` : `Rs${Math.round(n)}`

export function StateLifeSection() {
  const data = useWealth()
  const sl = data.stateLife
  const s = stateLifeSummary(sl)
  const series = Array.from({ length: sl.term + 1 }, (_, y) => ({
    year: y,
    maturity: stateLifeAt(sl, y).maturity,
    principal: sl.annualPremium * y,
  }))

  return (
    <div className="flex flex-col gap-4">
      <Panel title="State Life endowment" description="Table 03 policy — estimates use Dec 31, 2025 valuation bonus rates.">
        <div className="grid grid-cols-2 gap-3">
          <Stat
            className="col-span-2"
            label="Estimated maturity value"
            value={fmt(s.maturityValue, 'PKR')}
            sub={`≈ ${money(toKrw(s.maturityValue, 'PKR', data.fx))}`}
            tone="primary"
          />
          <Stat label="Principal paid" value={fmt(s.principalPaid, 'PKR')} sub={`of ${fmt(s.totalPremiums, 'PKR')}`} />
          <Stat label="Total est. bonuses" value={fmt(s.totalBonuses, 'PKR')} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              {sl.yearsPaid} of {sl.term} years paid
            </span>
            <span>{pct(s.progress * 100, 0)}</span>
          </div>
          <Progress value={s.progress} label="Premium payment progress" />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Counted in net worth at principal paid plus vested reversionary bonuses: {fmt(s.currentValue, 'PKR')}.
        </p>
      </Panel>

      <Panel foldable title="Accumulation" description="Maturity value vs. principal paid by policy year">
        <MultiLineChart
          data={series}
          yFormat={pkrCompact}
          series={[
            { key: 'maturity', label: 'Maturity value', color: 'var(--chart-1)' },
            { key: 'principal', label: 'Principal paid', color: 'var(--chart-2)', dashed: true },
          ]}
        />
      </Panel>

      <Panel foldable title="Policy">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Annual premium" suffix="PKR" value={sl.annualPremium} onChange={(v) => set({ annualPremium: v ?? 0 })} />
          <NumberField label="Years paid" value={sl.yearsPaid} onChange={(v) => set({ yearsPaid: Math.max(0, v ?? 0) })} />
          <NumberField label="Policy term" suffix="yrs" value={sl.term} onChange={(v) => set({ term: Math.max(1, v ?? 1) })} />
          <NumberField label="Sum assured" suffix="PKR" value={sl.sumAssured} onChange={(v) => set({ sumAssured: v ?? 0 })} />
        </div>
      </Panel>

      <Panel foldable title="Bonus rates" description="Per Rs 1,000 sum assured">
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Yrs 1–5" value={sl.bonus1to5} onChange={(v) => set({ bonus1to5: v ?? 0 })} />
          <NumberField label="Yrs 6–16" value={sl.bonus6to16} onChange={(v) => set({ bonus6to16: v ?? 0 })} />
          <NumberField label="Yrs 17+" value={sl.bonus17plus} onChange={(v) => set({ bonus17plus: v ?? 0 })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Terminal / yr after Y10" value={sl.terminalPerYear} onChange={(v) => set({ terminalPerYear: v ?? 0 })} />
          <NumberField label="Terminal cap" value={sl.terminalCap} onChange={(v) => set({ terminalCap: v ?? 0 })} />
        </div>
      </Panel>
    </div>
  )
}
