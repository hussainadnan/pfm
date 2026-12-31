export type Currency = 'KRW' | 'USD' | 'PKR'

export type Loan = {
  id: string
  name: string
  currency: Currency
  balance: number
  rate: number
  monthlyPayment: number
}

export type OtherAssetType = 'bank' | 'rental' | 'index' | 'cash'

export type OtherAsset = {
  id: string
  type: OtherAssetType
  name: string
  currency: Currency
  amount: number
  yieldPct: number
}

export type RdaLot = {
  id: string
  label: string
  kind: 'USD' | 'PKR'
  amount: number
  startDate: string
  rate: number
  wht: number
  compound: boolean
}

export type RdaCalc = {
  balance: number
  annualAddition: number
  rate: number
  wht: number
  years: number
  reinvest: boolean
}

export type Position = {
  id: string
  market: 'US' | 'KR'
  ticker: string
  name: string
  shares: number
  avgPrice: number
  price: number
}

export type Scenario = {
  stocksReturn: number
  pkrDep: number
  usdChange: number
  surplusInvested: number
}

export type ScenarioKey = 'conservative' | 'base' | 'optimistic'

export type AccentId = 'emerald' | 'ocean' | 'indigo' | 'rose' | 'gold' | 'graphite'

export type HistoryPoint = {
  date: string
  net: number
  assets?: number
  loans?: number
}

export type SecuritySettings = {
  enabled: boolean
  length: 4 | 6
  salt: string | null
  hash: string | null
  autoLockSec: number
  biometricId: string | null
}

export type WealthData = {
  history: HistoryPoint[]
  psu: { currentPrice: number; calculationMode: 'multiplier' | 'priceThresholds' }
  security: SecuritySettings
  theme: 'light' | 'dark'
  accent: { light: AccentId; dark: AccentId }
  displayCurrency: Currency
  ui: { panels: 'foldable' | 'expanded' }
  fx: { usdKrw: number; pkrKrw: number; updatedAt: string | null }
  cashflow: { income: number; expenses: number }
  stateLife: {
    annualPremium: number
    yearsPaid: number
    term: number
    sumAssured: number
    bonus1to5: number
    bonus6to16: number
    bonus17plus: number
    terminalPerYear: number
    terminalCap: number
  }
  rda: { lots: RdaLot[]; usdCalc: RdaCalc; pkrCalc: RdaCalc }
  stocks: Position[]
  pension: {
    balance: number
    returnPct: number
    monthlyOwn: number
    monthlyCompany: number
    asOf: string
    projYears: number
  }
  irp: {
    avgMonthlySalary: number
    yearsWorked: number
    override: number | null
    monthlyExtra: number
    returnPct: number
    asOf: string
    projYears: number
  }
  otherAssets: OtherAsset[]
  loans: Loan[]
  goal: { target: number; year: number; returnPct: number }
  scenarios: Record<ScenarioKey, Scenario>
}
