import type { Currency, Loan, RdaCalc, RdaLot, Scenario, WealthData } from './types'

export function toKrw(amount: number, currency: Currency, fx: WealthData['fx']) {
  if (currency === 'USD') return amount * fx.usdKrw
  if (currency === 'PKR') return amount * fx.pkrKrw
  return amount
}

/* ---------- Loans ---------- */

export function loanMonthlyInterest(loan: Loan) {
  return (loan.balance * loan.rate) / 100 / 12
}

export function loanPayoff(loan: Loan) {
  const interest = loanMonthlyInterest(loan)
  const principalPortion = loan.monthlyPayment - interest
  if (loan.monthlyPayment <= 0) return { principalPortion: 0, months: null as number | null, totalInterest: null as number | null }
  if (principalPortion <= 0) return { principalPortion, months: Infinity, totalInterest: Infinity }
  const i = loan.rate / 100 / 12
  const months =
    i === 0
      ? Math.ceil(loan.balance / loan.monthlyPayment)
      : Math.ceil(-Math.log(1 - (i * loan.balance) / loan.monthlyPayment) / Math.log(1 + i))
  const totalInterest = Math.max(0, months * loan.monthlyPayment - loan.balance)
  return { principalPortion, months, totalInterest }
}

export function loanTotals(data: WealthData) {
  let balance = 0
  let monthlyInterest = 0
  for (const loan of data.loans) {
    balance += toKrw(loan.balance, loan.currency, data.fx)
    monthlyInterest += toKrw(loanMonthlyInterest(loan), loan.currency, data.fx)
  }
  const weightedRate = balance > 0 ? ((monthlyInterest * 12) / balance) * 100 : 0
  return { balance, monthlyInterest, annualInterest: monthlyInterest * 12, weightedRate }
}

/* ---------- State Life ---------- */

export function stateLifeBonusRate(sl: WealthData['stateLife'], year: number) {
  if (year <= 5) return sl.bonus1to5
  if (year <= 16) return sl.bonus6to16
  return sl.bonus17plus
}

export function stateLifeAt(sl: WealthData['stateLife'], year: number) {
  const y = Math.max(0, Math.min(year, sl.term))
  const units = sl.sumAssured / 1000
  let reversionary = 0
  for (let k = 1; k <= y; k++) reversionary += units * stateLifeBonusRate(sl, k)
  const terminal = y >= sl.term ? units * Math.min(sl.terminalCap, Math.max(0, sl.term - 10) * sl.terminalPerYear) : 0
  const principal = sl.annualPremium * y
  const maturity = sl.sumAssured + reversionary + units * Math.min(sl.terminalCap, Math.max(0, y - 10) * sl.terminalPerYear)
  return { principal, reversionary, terminal, accrued: principal + reversionary + terminal, maturity }
}

export function stateLifeSummary(sl: WealthData['stateLife']) {
  const final = stateLifeAt(sl, sl.term)
  const now = stateLifeAt(sl, sl.yearsPaid)
  const units = sl.sumAssured / 1000
  const terminalAtMaturity = units * Math.min(sl.terminalCap, Math.max(0, sl.term - 10) * sl.terminalPerYear)
  const maturityValue = sl.sumAssured + final.reversionary + terminalAtMaturity
  return {
    principalPaid: now.principal,
    currentValue: now.principal + now.reversionary,
    totalBonuses: final.reversionary + terminalAtMaturity,
    maturityValue,
    totalPremiums: sl.annualPremium * sl.term,
    progress: sl.term > 0 ? sl.yearsPaid / sl.term : 0,
  }
}

/* ---------- RDA ---------- */

export function lotStatus(lot: RdaLot, today = new Date()) {
  const start = new Date(lot.startDate)
  const days = Math.max(0, Math.floor((today.getTime() - start.getTime()) / 86_400_000))
  const netRate = (lot.rate / 100) * (1 - lot.wht / 100)
  const profit = lot.compound
    ? lot.amount * (Math.pow(1 + netRate, days / 365) - 1)
    : lot.amount * netRate * (days / 365)
  return { days, netRate, profit, value: lot.amount + profit }
}

export function rdaTotals(data: WealthData) {
  let value = 0
  let invested = 0
  let annualProfit = 0
  for (const lot of data.rda.lots) {
    const s = lotStatus(lot)
    value += toKrw(s.value, lot.kind, data.fx)
    invested += toKrw(lot.amount, lot.kind, data.fx)
    annualProfit += toKrw(s.value * s.netRate, lot.kind, data.fx)
  }
  return { value, invested, perYear: annualProfit, perMonth: annualProfit / 12, perDay: annualProfit / 365 }
}

export function rdaKindValue(data: WealthData, kind: 'USD' | 'PKR') {
  return data.rda.lots
    .filter((l) => l.kind === kind)
    .reduce((sum, l) => sum + toKrw(lotStatus(l).value, kind, data.fx), 0)
}

export function rdaProjection(calc: RdaCalc) {
  const r = (calc.rate / 100) * (1 - calc.wht / 100)
  let balance = calc.balance
  let paidOut = 0
  let contributed = calc.balance
  const rows: { year: number; balance: number; paidOut: number }[] = [{ year: 0, balance, paidOut }]
  for (let y = 1; y <= calc.years; y++) {
    const profit = balance * r
    if (calc.reinvest) balance += profit
    else paidOut += profit
    balance += calc.annualAddition
    contributed += calc.annualAddition
    rows.push({ year: y, balance, paidOut })
  }
  return { rows, maturity: balance + paidOut, contributed, profit: balance + paidOut - contributed }
}

/* ---------- Stocks ---------- */

export function positionValues(p: WealthData['stocks'][number], fx: WealthData['fx']) {
  const cur: Currency = p.market === 'US' ? 'USD' : 'KRW'
  const value = toKrw(p.shares * p.price, cur, fx)
  const cost = toKrw(p.shares * p.avgPrice, cur, fx)
  return { value, cost, pl: value - cost, plPct: cost > 0 ? ((value - cost) / cost) * 100 : 0 }
}

export function stockTotals(data: WealthData) {
  let value = 0
  let cost = 0
  let usValue = 0
  for (const p of data.stocks) {
    const v = positionValues(p, data.fx)
    value += v.value
    cost += v.cost
    if (p.market === 'US') usValue += v.value
  }
  return { value, cost, pl: value - cost, plPct: cost > 0 ? ((value - cost) / cost) * 100 : 0, usValue, krValue: value - usValue }
}

/* ---------- Pension & IRP ---------- */

function futureValue(balance: number, monthly: number, annualPct: number, years: number) {
  const i = annualPct / 100 / 12
  const n = years * 12
  if (i === 0) return balance + monthly * n
  return balance * Math.pow(1 + i, n) + monthly * ((Math.pow(1 + i, n) - 1) / i)
}

export function monthsSince(date: string, now = new Date()) {
  const d = new Date(`${date}T00:00:00`)
  if (Number.isNaN(d.getTime())) return 0
  let m = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth())
  if (now.getDate() < d.getDate()) m -= 1
  return Math.max(0, m)
}

function addMonths(date: string, months: number) {
  const d = new Date(`${date}T00:00:00`)
  if (Number.isNaN(d.getTime())) return new Date()
  d.setMonth(d.getMonth() + months)
  return d
}

/** Entered IRP base balance (manual override, or one month of salary per year worked). */
export function irpBalance(irp: WealthData['irp']) {
  return irp.override ?? irp.avgMonthlySalary * irp.yearsWorked
}

function irpStep(balance: number, irp: WealthData['irp']) {
  return balance * (1 + irp.returnPct / 100) + irp.avgMonthlySalary + irp.monthlyExtra * 12
}

/** Pension grows every month: contributions are added and returns compound monthly since the as-of date. */
export function pensionNow(pension: WealthData['pension'], now = new Date()) {
  const months = monthsSince(pension.asOf, now)
  const monthly = pension.monthlyOwn + pension.monthlyCompany
  return {
    months,
    monthly,
    value: futureValue(pension.balance, monthly, pension.returnPct, months / 12),
    nextUpdate: addMonths(pension.asOf, months + 1),
  }
}

/** IRP steps up once per year: one month of salary plus a year of extra contributions and returns. */
export function irpNow(irp: WealthData['irp'], now = new Date()) {
  const years = Math.floor(monthsSince(irp.asOf, now) / 12)
  let value = irpBalance(irp)
  for (let y = 0; y < years; y++) value = irpStep(value, irp)
  return {
    years,
    value,
    annualAdd: irp.avgMonthlySalary + irp.monthlyExtra * 12,
    nextUpdate: addMonths(irp.asOf, (years + 1) * 12),
  }
}

export function retirementSeries(data: WealthData, years = 20) {
  const { pension, irp } = data
  const p0 = pensionNow(pension)
  let irpValue = irpNow(irp).value
  return Array.from({ length: years + 1 }, (_, y) => {
    if (y > 0) irpValue = irpStep(irpValue, irp)
    const p = futureValue(p0.value, p0.monthly, pension.returnPct, y)
    return { year: y, pension: p, irp: irpValue, total: p + irpValue }
  })
}

/* ---------- Other assets ---------- */

export function otherAssetsTotal(data: WealthData) {
  return data.otherAssets.reduce((s, a) => s + toKrw(a.amount, a.currency, data.fx), 0)
}

/* ---------- Net worth ---------- */

export function netWorth(data: WealthData) {
  const stateLife = toKrw(stateLifeSummary(data.stateLife).currentValue, 'PKR', data.fx)
  const rda = rdaTotals(data).value
  const stocks = stockTotals(data).value
  const retirement = pensionNow(data.pension).value + irpNow(data.irp).value
  const other = otherAssetsTotal(data)
  const assets = stateLife + rda + stocks + retirement + other
  const loans = loanTotals(data).balance
  return {
    buckets: [
      { key: 'stateLife', label: 'State Life', value: stateLife },
      { key: 'rda', label: 'RDA NPCs', value: rda },
      { key: 'stocks', label: 'Stocks/ETFs', value: stocks },
      { key: 'retirement', label: 'Pension+IRP', value: retirement },
      { key: 'other', label: 'Other Assets', value: other },
    ],
    assets,
    loans,
    net: assets - loans,
  }
}

/* ---------- Projections ---------- */

export function projectScenario(data: WealthData, s: Scenario, years = 20) {
  const fx = data.fx
  const stocksR = s.stocksReturn / 100
  const pkrDep = s.pkrDep / 100
  const usdChg = s.usdChange / 100
  const sl = data.stateLife
  const stocks = stockTotals(data)
  const retirement = retirementSeries(data, years)

  let usStocks = stocks.usValue
  let krStocks = stocks.krValue
  let invested = 0
  let rdaUsd = rdaKindValue(data, 'USD')
  let rdaPkr = rdaKindValue(data, 'PKR')
  const usdNet = (data.rda.usdCalc.rate / 100) * (1 - data.rda.usdCalc.wht / 100)
  const pkrNet = (data.rda.pkrCalc.rate / 100) * (1 - data.rda.pkrCalc.wht / 100)
  let others = data.otherAssets.map((a) => ({ ...a, krw: toKrw(a.amount, a.currency, fx) }))
  let loans = data.loans.map((l) => ({ ...l, krw: toKrw(l.balance, l.currency, fx) }))

  const rows: number[] = []
  for (let y = 0; y <= years; y++) {
    if (y > 0) {
      usStocks *= (1 + stocksR) * (1 + usdChg)
      krStocks *= 1 + stocksR
      invested = invested * (1 + stocksR) + s.surplusInvested
      rdaUsd *= (1 + usdNet) * (1 + usdChg)
      rdaPkr *= (1 + pkrNet) * (1 - pkrDep)
      others = others.map((a) => {
        const fxAdj = a.currency === 'USD' ? 1 + usdChg : a.currency === 'PKR' ? 1 - pkrDep : 1
        return { ...a, krw: a.krw * (1 + a.yieldPct / 100) * fxAdj }
      })
      loans = loans.map((l) => {
        const fxAdj = l.currency === 'USD' ? 1 + usdChg : l.currency === 'PKR' ? 1 - pkrDep : 1
        return { ...l, krw: l.krw * fxAdj }
      })
    }
    const pkrRate = fx.pkrKrw * Math.pow(1 - pkrDep, y)
    const slPkr = (() => {
      const yr = sl.yearsPaid + y
      if (yr >= sl.term) return stateLifeSummary(sl).maturityValue
      const at = stateLifeAt(sl, yr)
      return at.principal + at.reversionary
    })()
    const assets =
      usStocks +
      krStocks +
      invested +
      rdaUsd +
      rdaPkr +
      others.reduce((t, a) => t + a.krw, 0) +
      retirement[y].total +
      slPkr * pkrRate
    rows.push(assets - loans.reduce((t, l) => t + l.krw, 0))
  }
  return rows
}

/* ---------- Goal ---------- */

export function goalPlan(data: WealthData, currentNet: number, now = new Date()) {
  const { target, year, returnPct } = data.goal
  const years = Math.max(0, year - now.getFullYear())
  const months = years * 12
  const i = returnPct / 100 / 12
  const surplus = data.cashflow.income - data.cashflow.expenses
  const growth = Math.pow(1 + i, months)
  const annuity = i === 0 ? months : (growth - 1) / i
  const projected = currentNet * growth + Math.max(0, surplus) * annuity
  const required = months > 0 ? Math.max(0, (target - currentNet * growth) / annuity) : Math.max(0, target - currentNet)
  return {
    years,
    projected,
    required,
    extraNeeded: Math.max(0, required - Math.max(0, surplus)),
    progress: target > 0 ? Math.max(0, Math.min(1, currentNet / target)) : 0,
    onTrack: projected >= target,
  }
}
