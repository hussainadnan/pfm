'use client'

import { MultiLineChart } from '@/components/charts'
import { NumberField, Panel, Stat, TextField } from '@/components/kit'
import { irpBalance, irpNow, pensionNow, retirementSeries } from '@/lib/calc'
import { today } from '@/lib/defaults'
import { compactKrw, money } from '@/lib/format'
import { updateData, useWealth } from '@/lib/store'
import type { WealthData } from '@/lib/types'
import { cn } from '@/lib/utils'

const YEAR_OPTIONS = [1, 3, 5, 10, 15, 20, 30]

function setPension(patch: Partial<WealthData['pension']>) {
  updateData((d) => ({ ...d, pension: { ...d.pension, ...patch } }))
}
function setIrp(patch: Partial<WealthData['irp']>) {
  updateData((d) => ({ ...d, irp: { ...d.irp, ...patch } }))
}

const dateFmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function GrowthBanner({
  label,
  current,
  cadence,
  nextUpdate,
  years,
  onYears,
  projected,
  tone,
}: {
  label: string
  current: number
  cadence: string
  nextUpdate: Date
  years: number
  onYears: (y: number) => void
  projected: number
  tone: 'primary' | 'accent'
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        'flex flex-col gap-3 rounded-2xl p-4',
        tone === 'primary' ? 'bg-primary text-primary-foreground' : 'bg-[var(--chart-2)] text-slate-950',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs font-medium opacity-80">{label}</span>
          <span className="truncate font-mono text-2xl font-semibold tracking-tight tabular-nums">{money(current)}</span>
          <span className="text-xs opacity-80">
            {cadence} · next {dateFmt(nextUpdate)}
          </span>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
          <span className="text-xs opacity-80">In {years} yr{years === 1 ? '' : 's'}</span>
          <span className="font-mono text-lg font-semibold tabular-nums">{compactKrw(projected)}</span>
        </div>
      </div>
      <div role="radiogroup" aria-label={`${label} projection years`} className="flex gap-1 overflow-x-auto">
        {YEAR_OPTIONS.map((y) => (
          <button
            key={y}
            type="button"
            role="radio"
            aria-checked={years === y}
            onClick={() => onYears(y)}
            className={cn(
              'h-8 min-w-10 flex-1 rounded-lg px-2 font-mono text-xs font-medium tabular-nums transition-colors',
              tone === 'primary'
                ? years === y
                  ? 'bg-primary-foreground text-primary'
                  : 'bg-primary-foreground/15'
                : years === y
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground',
            )}
          >
            {y}Y
          </button>
        ))}
      </div>
    </section>
  )
}

export function PensionSection() {
  const data = useWealth()
  const { pension, irp } = data
  const pNow = pensionNow(pension)
  const iNow = irpNow(irp)
  const maxYears = Math.max(20, pension.projYears, irp.projYears)
  const series = retirementSeries(data, maxYears)
  const y20 = series[20]

  return (
    <div className="flex flex-col gap-4">
      <GrowthBanner
        label="Personal pension"
        current={pNow.value}
        cadence={`+${compactKrw(pNow.monthly)} monthly`}
        nextUpdate={pNow.nextUpdate}
        years={pension.projYears}
        onYears={(y) => setPension({ projYears: y })}
        projected={series[pension.projYears].pension}
        tone="primary"
      />
      <GrowthBanner
        label="IRP balance"
        current={iNow.value}
        cadence={`+${compactKrw(iNow.annualAdd)} yearly`}
        nextUpdate={iNow.nextUpdate}
        years={irp.projYears}
        onYears={(y) => setIrp({ projYears: y })}
        projected={series[irp.projYears].irp}
        tone="accent"
      />

      <Panel foldable title="Personal pension settings" description="Grows every month with your and company contributions">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Balance (₩)"
            value={pension.balance}
            onChange={(v) => setPension({ balance: v ?? 0, asOf: today() })}
          />
          <TextField label="Balance as of" type="date" value={pension.asOf} onChange={(v) => setPension({ asOf: v })} />
          <NumberField label="Your monthly (₩)" value={pension.monthlyOwn} onChange={(v) => setPension({ monthlyOwn: v ?? 0 })} />
          <NumberField label="Company monthly (₩)" value={pension.monthlyCompany} onChange={(v) => setPension({ monthlyCompany: v ?? 0 })} />
          <NumberField className="col-span-2" label="Annual return" suffix="%" value={pension.returnPct} onChange={(v) => setPension({ returnPct: v ?? 0 })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Added / month" value={money(pNow.monthly)} />
          <Stat label="Months grown" value={pNow.months} sub="since as-of date" />
        </div>
      </Panel>

      <Panel foldable title="IRP settings" description="Steps up once a year: one month of salary plus returns">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Avg monthly salary (₩)"
            value={irp.avgMonthlySalary}
            onChange={(v) => setIrp({ avgMonthlySalary: v ?? 0 })}
          />
          <NumberField label="Years worked" value={irp.yearsWorked} onChange={(v) => setIrp({ yearsWorked: v ?? 0, asOf: today() })} />
          <NumberField
            label="Manual balance (₩, optional)"
            value={irp.override}
            allowEmpty
            onChange={(v) => setIrp({ override: v, asOf: today() })}
          />
          <TextField label="Balance as of" type="date" value={irp.asOf} onChange={(v) => setIrp({ asOf: v })} />
          <NumberField label="Extra monthly (₩)" value={irp.monthlyExtra} onChange={(v) => setIrp({ monthlyExtra: v ?? 0 })} />
          <NumberField label="Annual return" suffix="%" value={irp.returnPct} onChange={(v) => setIrp({ returnPct: v ?? 0 })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Starting balance" value={compactKrw(irpBalance(irp))} sub={irp.override === null ? 'Auto-calculated' : 'Manual'} />
          <Stat label="Yearly increases" value={iNow.years} sub="applied so far" />
        </div>
      </Panel>

      <Panel
        foldable
        defaultOpen
        title="Retirement growth"
        action={<span className="rounded-full bg-muted px-2.5 py-1 font-mono text-xs tabular-nums">Y20 {compactKrw(y20.total)}</span>}
      >
        <MultiLineChart
          data={series.slice(0, 21)}
          series={[
            { key: 'total', label: 'Total', color: 'var(--chart-1)' },
            { key: 'pension', label: 'Pension', color: 'var(--chart-3)' },
            { key: 'irp', label: 'IRP', color: 'var(--chart-2)', dashed: true },
          ]}
        />
      </Panel>
    </div>
  )
}
