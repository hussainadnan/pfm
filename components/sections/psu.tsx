'use client'

import { NumberField, Panel, Stat } from '@/components/kit'
import { compactKrw } from '@/lib/format'
import { useWealth, updateData } from '@/lib/store'

const BASE_PRICE = 85345
const VESTS = ['2028-10-13', '2029-10-15', '2030-10-29']
const SALARY_LOW = 60_000_000
const SALARY_HIGH = 70_000_000

function multiplier(price: number) {
  const gain = (price / BASE_PRICE - 1) * 100
  if (gain < 20) return 0
  if (gain < 40) return 0.5
  if (gain < 60) return 1
  if (gain < 80) return 1.3
  return 2
}

// Korean national income-tax brackets; local income tax is estimated at 10% of national tax.
function nationalIncomeTax(taxableIncome: number) {
  const bands: [number, number][] = [
    [14_000_000, 0.06], [50_000_000, 0.15], [88_000_000, 0.24],
    [150_000_000, 0.35], [300_000_000, 0.38], [500_000_000, 0.40],
    [1_000_000_000, 0.42], [Infinity, 0.45],
  ]
  let tax = 0
  let lower = 0
  for (const [upper, rate] of bands) {
    tax += Math.max(0, Math.min(taxableIncome, upper) - lower) * rate
    if (taxableIncome <= upper) break
    lower = upper
  }
  return tax
}

// Approximate 근로소득공제, then basic personal deduction. Other deductions and credits are omitted.
function earnedIncomeDeduction(wage: number) {
  if (wage <= 5_000_000) return wage * 0.70
  if (wage <= 15_000_000) return 3_500_000 + (wage - 5_000_000) * 0.40
  if (wage <= 45_000_000) return 7_500_000 + (wage - 15_000_000) * 0.15
  if (wage <= 100_000_000) return 12_000_000 + (wage - 45_000_000) * 0.05
  if (wage <= 300_000_000) return 14_750_000 + (wage - 100_000_000) * 0.02
  return 18_750_000 + (wage - 300_000_000) * 0.02
}

function estimatedIncrementalTax(salary: number, psuIncome: number) {
  const baseTaxable = Math.max(0, salary - earnedIncomeDeduction(salary) - 1_500_000)
  const combinedWage = salary + psuIncome
  const combinedTaxable = Math.max(0, combinedWage - earnedIncomeDeduction(combinedWage) - 1_500_000)
  const national = nationalIncomeTax(combinedTaxable) - nationalIncomeTax(baseTaxable)
  return Math.max(0, national * 1.1)
}

const won = (value: number) => `₩${Math.round(value).toLocaleString('en-US')}`

export function PsuSection() {
  const data = useWealth()
  const price = data.psu.currentPrice
  const setPsu = (patch: Partial<typeof data.psu>) => updateData(d => ({ ...d, psu: { ...d.psu, ...patch } }))
  const mode = data.psu.calculationMode
  const mult = mode === 'priceThresholds' ? (price > 180000 ? 2 : price > 120000 ? 1 : 0) : multiplier(price)
  const shares = Math.floor(200 * mult)
  const perVesting = shares / 3
  const valuation = shares * price
  const gainPct = (price / BASE_PRICE - 1) * 100
  const annualGross = perVesting * price
  const annualNetLow = annualGross - estimatedIncrementalTax(SALARY_LOW, annualGross)
  const annualNetHigh = annualGross - estimatedIncrementalTax(SALARY_HIGH, annualGross)

  return <div className="flex flex-col gap-4">
    <section className="rounded-2xl bg-primary p-5 text-primary-foreground flex flex-col gap-3">
      <div className="text-sm opacity-80">PSU</div>
      <div className="font-mono text-3xl font-semibold tabular-nums">{shares.toLocaleString()} shares</div>
      <div className="text-sm opacity-85">Estimated total grant at current price · {mult}× multiplier</div>
      <div className="grid grid-cols-2 gap-3 border-t border-primary-foreground/20 pt-3">
        <div><div className="text-xs opacity-75">Current valuation</div><div className="font-mono text-lg font-semibold">{compactKrw(valuation)}</div></div>
        <div><div className="text-xs opacity-75">Price vs base</div><div className="font-mono text-lg font-semibold">{gainPct.toFixed(1)}%</div></div>
      </div>
      <div className="border-t border-primary-foreground/20 pt-3">
        <div className="text-xs opacity-75">Estimated annual amount after Korean income tax</div>
        <div className="font-mono text-lg font-semibold">{compactKrw(annualNetLow)}–{compactKrw(annualNetHigh)}</div>
        <div className="text-xs opacity-75">Each vesting year · salary baseline ₩60–70M · before other personal deductions/credits</div>
      </div>
    </section>

    <Panel title="PSU price & grant assumptions" description="Base price: ₩85,345 on 15 Oct 2025. Reference quote: ₩176,500 on 31 Dec 2026. Change the price to recalculate the estimate.">
      <details>
        <summary className="cursor-pointer select-none py-1 text-sm font-semibold">Show price and grant assumptions</summary>
        <div className="mt-3 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1"><button type="button" onClick={() => setPsu({ calculationMode: 'multiplier' })} className={`h-9 rounded-lg text-xs font-semibold ${mode === 'multiplier' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>Multiplier table</button><button type="button" onClick={() => setPsu({ calculationMode: 'priceThresholds' })} className={`h-9 rounded-lg text-xs font-semibold ${mode === 'priceThresholds' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>₩120k / ₩180k rule</button></div>
          <NumberField label="Share price (₩)" value={price} onChange={v => setPsu({ currentPrice: v ?? 0 })} />
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Base shares" value="200" />
            <Stat label="Multiplier" value={`${mult}×`} />
            <Stat label="Estimated total shares" value={shares.toLocaleString()} tone="primary" />
            <Stat label="Per vesting portion" value={perVesting.toFixed(2)} />
          </div>
          <div className="rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">{mode === 'multiplier' ? 'The multiplier is based on price appreciation relative to ₩85,345: below +20% = 0×; +20–40% = 0.5×; +40–60% = 1×; +60–80% = 1.3×; +80% to below +100% = 2×. For prices above +100%, this estimate assumes the multiplier remains capped at 2× because no higher tier was supplied.' : 'Threshold interpretation: above ₩120,000 = 200 shares; above ₩180,000 = 400 shares; at or below ₩120,000 = 0 shares.'}</div>
          <p className="text-xs leading-relaxed text-muted-foreground">The two calculation modes are shown separately because the supplied multiplier table and the ₩120,000 / ₩180,000 examples produce different results for some prices. At the reference price of ₩176,500, the multiplier-table estimate is 400 shares (assuming the 2× cap continues above +100%); the threshold-rule estimate is 200 shares.</p>
        </div>
      </details>
    </Panel>

    <Panel title="Vesting schedule" description="One-third of the calculated grant is scheduled on each date.">
      <details>
        <summary className="cursor-pointer select-none py-1 text-sm font-semibold">Show vesting dates and estimated proceeds</summary>
        <div className="mt-2">
          {VESTS.map((date, i) => <div key={date} className="flex items-center justify-between gap-3 border-b last:border-0 py-3"><div><div className="text-sm font-semibold">{date}</div><div className="text-xs text-muted-foreground">{i + 1} of 3 vesting portions</div></div><div className="text-right"><div className="font-mono font-semibold">{perVesting.toFixed(2)} shares</div><div className="text-xs text-muted-foreground">Gross {compactKrw(perVesting * price)}</div><div className="text-xs text-muted-foreground">Net est. {compactKrw(annualNetLow)}–{compactKrw(annualNetHigh)}</div></div></div>)}
        </div>
      </details>
    </Panel>

    <Panel title="Multiplier reference">
      <details>
        <summary className="cursor-pointer select-none py-1 text-sm font-semibold">Show multiplier table</summary>
        <div className="mt-2">
          {[[0,20,'0×'],[20,40,'0.5×'],[40,60,'1×'],[60,80,'1.3×'],[80,100,'2×']].map(([a,b,m]) => <div key={String(a)} className="flex justify-between border-b last:border-0 py-2 text-sm"><span>{a}% to below {b}% appreciation{a===80?'+':''}</span><strong>{m}</strong></div>)}
        </div>
      </details>
    </Panel>

    <p className="px-1 text-xs leading-relaxed text-muted-foreground">Tax estimate assumes PSU vesting value is added to employment income in each vesting year. It applies Korean progressive national income-tax brackets plus 10% local income tax, estimates the earned-income deduction and ₩1.5M basic deduction, and compares tax with and without PSU income. It excludes pension/insurance contributions, other deductions, tax credits, withholding adjustments and individual circumstances. Actual payroll tax may differ. Planning estimate only; employer award terms and final vesting remain controlling.</p>
  </div>
}
