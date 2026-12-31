'use client'

import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { NumberField, Panel, Row, Segmented, SelectField, Stat, TextField } from '@/components/kit'
import { loanMonthlyInterest, loanPayoff, loanTotals, otherAssetsTotal, toKrw } from '@/lib/calc'
import { compactKrw, fmt, money, pct } from '@/lib/format'
import { uid, updateData, useWealth } from '@/lib/store'
import type { Currency, Loan, OtherAsset, OtherAssetType } from '@/lib/types'

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'KRW', label: 'KRW ₩' },
  { value: 'USD', label: 'USD $' },
  { value: 'PKR', label: 'PKR Rs' },
]

const ASSET_TYPES: { value: OtherAssetType; label: string }[] = [
  { value: 'bank', label: 'Bank deposit / savings' },
  { value: 'rental', label: 'Rental security deposit' },
  { value: 'index', label: 'Index fund' },
  { value: 'cash', label: 'Cash / emergency fund' },
]

export function WalletSection({ initialTab = 'loans' }: { initialTab?: 'loans' | 'assets' }) {
  const [tab, setTab] = useState<'loans' | 'assets'>(initialTab)
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Wallet sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'loans', label: 'Loans' },
          { value: 'assets', label: 'Other assets' },
        ]}
      />
      {tab === 'loans' ? <Loans /> : <Assets />}
    </div>
  )
}

function updateLoan(id: string, patch: Partial<Loan>) {
  updateData((d) => ({ ...d, loans: d.loans.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))
}

function Loans() {
  const data = useWealth()
  const totals = loanTotals(data)
  const [editing, setEditing] = useState<string | null>(null)

  const addLoan = () => {
    const id = uid()
    updateData((d) => ({
      ...d,
      loans: [...d.loans, { id, name: 'New loan', currency: 'KRW', balance: 0, rate: 0, monthlyPayment: 0 }],
    }))
    setEditing(id)
  }

  return (
    <>
      <section className="flex flex-col gap-3 rounded-2xl bg-debt p-5 text-debt-foreground">
        <span className="text-sm font-medium opacity-85">Interest you pay each month</span>
        <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums">{money(totals.monthlyInterest)}</span>
        <dl className="grid grid-cols-3 gap-3 border-t border-debt-foreground/25 pt-3 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-80">Total debt</dt>
            <dd className="font-mono font-medium tabular-nums">{compactKrw(totals.balance)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-80">Per year</dt>
            <dd className="font-mono font-medium tabular-nums">{compactKrw(totals.annualInterest)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="opacity-80">Avg rate</dt>
            <dd className="font-mono font-medium tabular-nums">{pct(totals.weightedRate, 2)}</dd>
          </div>
        </dl>
      </section>

      {data.loans.length === 0 && (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No loans yet. Add one to track the interest you pay.
        </p>
      )}

      {data.loans.map((loan) => (
        <LoanCard
          key={loan.id}
          loan={loan}
          fx={data.fx}
          editing={editing === loan.id}
          onEdit={() => setEditing(editing === loan.id ? null : loan.id)}
        />
      ))}

      <button
        type="button"
        onClick={addLoan}
        className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-dashed text-sm font-medium text-primary"
      >
        <Plus className="size-4" aria-hidden />
        Add loan
      </button>
    </>
  )
}

function LoanCard({
  loan,
  fx,
  editing,
  onEdit,
}: {
  loan: Loan
  fx: ReturnType<typeof useWealth>['fx']
  editing: boolean
  onEdit: () => void
}) {
  const interest = loanMonthlyInterest(loan)
  const payoff = loanPayoff(loan)
  const isKrw = loan.currency === 'KRW'

  return (
    <Panel
      title={loan.name || 'Untitled loan'}
      description={`${fmt(loan.balance, loan.currency)} at ${pct(loan.rate, 2)}`}
      action={
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={editing ? 'Done editing' : `Edit ${loan.name}`}
            className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground"
          >
            {editing ? <Check className="size-4" aria-hidden /> : <Pencil className="size-4" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => updateData((d) => ({ ...d, loans: d.loans.filter((l) => l.id !== loan.id) }))}
            aria-label={`Delete ${loan.name}`}
            className="flex size-10 items-center justify-center rounded-xl bg-muted text-destructive"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Monthly interest"
          value={fmt(interest, loan.currency)}
          sub={isKrw ? undefined : `≈ ${money(toKrw(interest, loan.currency, fx))}`}
          tone="debt"
        />
        <Stat
          label="Daily interest"
          value={fmt(interest / (365 / 12), loan.currency)}
          sub={`${fmt(interest * 12, loan.currency)} / yr`}
        />
      </div>

      {loan.monthlyPayment > 0 && (
        <div className="flex flex-col divide-y rounded-xl border px-3">
          <Row label="Monthly payment" value={fmt(loan.monthlyPayment, loan.currency)} />
          <Row label="Goes to interest" value={fmt(Math.min(interest, loan.monthlyPayment), loan.currency)} tone="debt" />
          <Row label="Goes to principal" value={fmt(Math.max(0, payoff.principalPortion), loan.currency)} tone="primary" />
          <Row
            label="Paid off in"
            value={
              payoff.months === Infinity || payoff.months === null
                ? 'Never — payment below interest'
                : `${Math.floor(payoff.months / 12)}y ${payoff.months % 12}m`
            }
          />
          {payoff.totalInterest !== null && Number.isFinite(payoff.totalInterest) && (
            <Row label="Interest until payoff" value={fmt(payoff.totalInterest, loan.currency)} />
          )}
        </div>
      )}

      {editing && (
        <div className="grid grid-cols-2 gap-3 border-t pt-4">
          <TextField className="col-span-2" label="Loan name" value={loan.name} onChange={(v) => updateLoan(loan.id, { name: v })} />
          <SelectField label="Currency" value={loan.currency} options={CURRENCIES} onChange={(v) => updateLoan(loan.id, { currency: v })} />
          <NumberField label="Interest rate" suffix="%" value={loan.rate} onChange={(v) => updateLoan(loan.id, { rate: v ?? 0 })} />
          <NumberField
            className="col-span-2"
            label="Current balance"
            suffix={loan.currency}
            value={loan.balance}
            onChange={(v) => updateLoan(loan.id, { balance: v ?? 0 })}
          />
          <NumberField
            className="col-span-2"
            label="Monthly payment (optional)"
            suffix={loan.currency}
            value={loan.monthlyPayment}
            onChange={(v) => updateLoan(loan.id, { monthlyPayment: v ?? 0 })}
          />
        </div>
      )}
    </Panel>
  )
}

function updateAsset(id: string, patch: Partial<OtherAsset>) {
  updateData((d) => ({ ...d, otherAssets: d.otherAssets.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))
}

function Assets() {
  const data = useWealth()
  const total = otherAssetsTotal(data)
  const yearlyYield = data.otherAssets.reduce(
    (s, a) => s + toKrw((a.amount * a.yieldPct) / 100, a.currency, data.fx),
    0,
  )

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Other assets" value={compactKrw(total)} tone="primary" className="bg-card border" />
        <Stat label="Est. yield / month" value={money(yearlyYield / 12)} className="bg-card border" />
      </div>

      {data.otherAssets.map((a) => (
        <Panel
          key={a.id}
          title={a.name || 'Untitled asset'}
          description={ASSET_TYPES.find((t) => t.value === a.type)?.label}
          action={
            <button
              type="button"
              onClick={() => updateData((d) => ({ ...d, otherAssets: d.otherAssets.filter((x) => x.id !== a.id) }))}
              aria-label={`Delete ${a.name}`}
              className="flex size-10 items-center justify-center rounded-xl bg-muted text-destructive"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <TextField className="col-span-2" label="Name" value={a.name} onChange={(v) => updateAsset(a.id, { name: v })} />
            <SelectField className="col-span-2" label="Type" value={a.type} options={ASSET_TYPES} onChange={(v) => updateAsset(a.id, { type: v })} />
            <SelectField label="Currency" value={a.currency} options={CURRENCIES} onChange={(v) => updateAsset(a.id, { currency: v })} />
            <NumberField label="Yield" suffix="%/yr" value={a.yieldPct} onChange={(v) => updateAsset(a.id, { yieldPct: v ?? 0 })} />
            <NumberField
              className="col-span-2"
              label="Amount"
              suffix={a.currency}
              value={a.amount}
              onChange={(v) => updateAsset(a.id, { amount: v ?? 0 })}
            />
          </div>
          {a.currency !== 'KRW' && (
            <p className="text-xs text-muted-foreground">≈ {money(toKrw(a.amount, a.currency, data.fx))}</p>
          )}
        </Panel>
      ))}

      <button
        type="button"
        onClick={() =>
          updateData((d) => ({
            ...d,
            otherAssets: [...d.otherAssets, { id: uid(), type: 'bank', name: 'New asset', currency: 'KRW', amount: 0, yieldPct: 0 }],
          }))
        }
        className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-dashed text-sm font-medium text-primary"
      >
        <Plus className="size-4" aria-hidden />
        Add asset
      </button>
    </>
  )
}
