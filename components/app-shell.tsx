'use client'

import { Home, Landmark, LineChart, Moon, PiggyBank, Settings, Sun, Target, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Segmented } from '@/components/kit'
import { DataSection } from '@/components/sections/data'
import { HomeSection } from '@/components/sections/home'
import { PensionSection } from '@/components/sections/pension'
import { PlanSection } from '@/components/sections/plan'
import { RdaSection } from '@/components/sections/rda'
import { StateLifeSection } from '@/components/sections/state-life'
import { StocksSection } from '@/components/sections/stocks'
import { WalletSection } from '@/components/sections/wallet'
import { PsuSection } from '@/components/sections/psu'
import { LockScreen } from '@/components/lock-screen'
import { setDisplayContext } from '@/lib/format'
import { refreshFx } from '@/lib/live'
import { updateData, useWealth } from '@/lib/store'
import { applyTheme } from '@/lib/themes'
import type { Currency } from '@/lib/types'
import { cn } from '@/lib/utils'

const DISPLAY_OPTIONS: { value: Currency; label: string }[] = [
  { value: 'KRW', label: '₩ KRW' },
  { value: 'USD', label: '$ USD' },
  { value: 'PKR', label: 'Rs PKR' },
]

function CurrencyBar({ value, usdKrw, pkrKrw, live }: { value: Currency; usdKrw: number; pkrKrw: number; live: boolean }) {
  const rate =
    value === 'USD'
      ? `$1 = ₩${usdKrw.toLocaleString('en-US')}`
      : value === 'PKR'
        ? `Rs 1 = ₩${pkrKrw.toLocaleString('en-US')}`
        : `$1 = ₩${usdKrw.toLocaleString('en-US', { maximumFractionDigits: 0 })} · Rs 1 = ₩${pkrKrw}`
  return (
    <div className="flex items-center justify-between gap-3 px-4 pb-2.5">
      <div role="radiogroup" aria-label="Display currency" className="flex gap-1 rounded-lg bg-muted p-0.5">
        {DISPLAY_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => updateData((d) => ({ ...d, displayCurrency: o.value }))}
            className={cn(
              'h-7 rounded-md px-2.5 text-xs font-semibold transition-colors',
              value === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <span className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-muted-foreground tabular-nums">
        <span className={cn('size-1.5 shrink-0 rounded-full', live ? 'bg-primary' : 'bg-muted-foreground/40')} aria-hidden />
        <span className="sr-only">{live ? 'Live rate:' : 'Baseline rate:'}</span>
        <span className="truncate">{rate}</span>
      </span>
    </div>
  )
}

type Tab = 'home' | 'invest' | 'retire' | 'wallet' | 'plan' | 'data'
type InvestTab = 'stateLife' | 'rda' | 'stocks' | 'psu'

const NAV: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'invest', label: 'Invest', icon: LineChart },
  { id: 'retire', label: 'Retire', icon: PiggyBank },
  { id: 'wallet', label: 'Loans', icon: Wallet },
  { id: 'plan', label: 'Plan', icon: Target },
]

const TITLES: Record<Tab, string> = {
  home: 'PWM',
  invest: 'Investments',
  retire: 'Pension & IRP',
  wallet: 'Loans & assets',
  plan: 'Planning',
  data: 'Data & settings',
}

export function AppShell() {
  const data = useWealth()
  const [tab, setTab] = useState<Tab>('home')
  const [invest, setInvest] = useState<InvestTab>('stateLife')
  const mainRef = useRef<HTMLElement>(null)

  setDisplayContext({ currency: data.displayCurrency, usdKrw: data.fx.usdKrw, pkrKrw: data.fx.pkrKrw })

  useEffect(() => {
    applyTheme({ theme: data.theme, accent: data.accent })
  }, [data.theme, data.accent])

  const fxUpdatedAt = data.fx.updatedAt
  useEffect(() => {
    const stale = !fxUpdatedAt || Date.now() - new Date(fxUpdatedAt).getTime() > 3 * 60 * 60 * 1000
    if (stale) refreshFx().catch(() => {})
  }, [fxUpdatedAt])

  const go = (t: Tab) => {
    setTab(t)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="pt-safe sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            {tab === 'home' && <Landmark className="size-5 text-primary" aria-hidden />}
            <h1 className="text-lg font-semibold tracking-tight">{TITLES[tab]}</h1>
            {tab === 'home' && <span className="text-xs text-muted-foreground">Personal Wealth Management</span>}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label={data.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => updateData((d) => ({ ...d, theme: d.theme === 'dark' ? 'light' : 'dark' }))}
              className="flex size-10 items-center justify-center rounded-xl bg-muted"
            >
              {data.theme === 'dark' ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
            </button>
            <button
              type="button"
              aria-label="Data and settings"
              aria-pressed={tab === 'data'}
              onClick={() => go('data')}
              className={cn('flex size-10 items-center justify-center rounded-xl', tab === 'data' ? 'bg-primary text-primary-foreground' : 'bg-muted')}
            >
              <Settings className="size-4" aria-hidden />
            </button>
          </div>
        </div>
        <CurrencyBar
          value={data.displayCurrency}
          usdKrw={data.fx.usdKrw}
          pkrKrw={data.fx.pkrKrw}
          live={Boolean(data.fx.updatedAt)}
        />
      </header>

      <main ref={mainRef} className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-28">
        {tab === 'home' && <HomeSection onOpenLoans={() => go('wallet')} />}
        {tab === 'invest' && (
          <>
            <Segmented
              label="Investment type"
              value={invest}
              onChange={setInvest}
              options={[
                { value: 'stateLife', label: 'State Life' },
                { value: 'rda', label: 'RDA' },
                { value: 'stocks', label: 'Stocks' },
                { value: 'psu', label: 'Samsung PSU' },
              ]}
            />
            {invest === 'stateLife' && <StateLifeSection />}
            {invest === 'rda' && <RdaSection />}
            {invest === 'stocks' && <StocksSection />}
            {invest === 'psu' && <PsuSection />}
          </>
        )}
        {tab === 'retire' && <PensionSection />}
        {tab === 'wallet' && <WalletSection />}
        {tab === 'plan' && <PlanSection />}
        {tab === 'data' && <DataSection />}
      </main>

      <LockScreen />
      <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur">
        <ul className="mx-auto flex max-w-md">
          {NAV.map(({ id, label, icon: Icon }) => (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => go(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={cn(
                  'flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium',
                  tab === id ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
