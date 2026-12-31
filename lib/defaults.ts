import type { WealthData } from './types'

export const STORAGE_KEY = 'wealthpulse_data_v1'

export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const USD_NPC_PRESETS = [
  { label: '3 Months', rate: 6.75 },
  { label: '6 Months', rate: 7.0 },
  { label: '12 Months', rate: 7.25 },
  { label: '3 Years', rate: 7.5 },
  { label: '5 Years', rate: 7.75 },
]

export const PKR_NPC_PRESETS = [
  { label: '3 Months', rate: 11.75 },
  { label: '6 Months', rate: 12.0 },
  { label: '12 Months', rate: 12.25 },
  { label: '3 Years', rate: 12.5 },
  { label: '5 Years', rate: 12.75 },
]

export const DEFAULT_SECURITY: WealthData['security'] = {
  enabled: false,
  length: 4,
  salt: null,
  hash: null,
  autoLockSec: 60,
  biometricId: null,
}

export const DEFAULT_DATA: WealthData = {
  history: [],
  psu: { currentPrice: 176500, calculationMode: 'multiplier' },
  security: DEFAULT_SECURITY,
  theme: 'light',
  accent: { light: 'emerald', dark: 'emerald' },
  displayCurrency: 'KRW',
  ui: { panels: 'foldable' },
  fx: { usdKrw: 1335.41, pkrKrw: 4.83, updatedAt: null },
  cashflow: { income: 5_000_000, expenses: 3_000_000 },
  stateLife: {
    annualPremium: 1_000_000,
    yearsPaid: 4,
    term: 20,
    sumAssured: 20_000_000,
    bonus1to5: 52,
    bonus6to16: 117,
    bonus17plus: 178,
    terminalPerYear: 90,
    terminalCap: 1800,
  },
  rda: {
    lots: [],
    usdCalc: { balance: 10_000, annualAddition: 5_000, rate: 7.25, wht: 10, years: 5, reinvest: true },
    pkrCalc: { balance: 2_000_000, annualAddition: 500_000, rate: 12.25, wht: 10, years: 5, reinvest: true },
  },
  stocks: [],
  pension: { balance: 10_000_000, returnPct: 5, monthlyOwn: 300_000, monthlyCompany: 300_000, asOf: today(), projYears: 10 },
  irp: { avgMonthlySalary: 4_500_000, yearsWorked: 3, override: null, monthlyExtra: 0, returnPct: 4, asOf: today(), projYears: 10 },
  otherAssets: [
    { id: 'a1', type: 'bank', name: 'Savings account', currency: 'KRW', amount: 15_000_000, yieldPct: 3 },
    { id: 'a2', type: 'rental', name: 'Jeonse deposit', currency: 'KRW', amount: 100_000_000, yieldPct: 0 },
  ],
  loans: [
    { id: 'l1', name: 'Jeonse loan', currency: 'KRW', balance: 80_000_000, rate: 4.2, monthlyPayment: 0 },
  ],
  goal: { target: 1_000_000_000, year: 2036, returnPct: 6 },
  scenarios: {
    conservative: { stocksReturn: 4, pkrDep: 8, usdChange: -1, surplusInvested: 12_000_000 },
    base: { stocksReturn: 7, pkrDep: 5, usdChange: 0, surplusInvested: 24_000_000 },
    optimistic: { stocksReturn: 10, pkrDep: 3, usdChange: 1, surplusInvested: 36_000_000 },
  },
}
