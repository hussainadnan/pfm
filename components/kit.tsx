'use client'

import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { useWealth } from '@/lib/store'
import { cn } from '@/lib/utils'

export function Panel({
  title,
  description,
  action,
  children,
  className,
  foldable,
  defaultOpen = false,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  foldable?: boolean
  defaultOpen?: boolean
}) {
  const mode = useWealth().ui.panels
  const [open, setOpen] = useState(defaultOpen)
  const contentId = useId()
  const canFold = Boolean(foldable && title && mode === 'foldable')
  const expanded = !canFold || open

  return (
    <section className={cn('flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3">
          {canFold ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={contentId}
              onClick={() => setOpen((o) => !o)}
              className="-m-1 flex min-w-0 flex-1 items-start gap-2 rounded-lg p-1 text-left"
            >
              <ChevronDown
                className={cn('mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform', !expanded && '-rotate-90')}
                aria-hidden
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <h2 className="text-base font-semibold tracking-tight text-balance">{title}</h2>
                {description && <span className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</span>}
              </span>
            </button>
          ) : (
            <div className="flex flex-col gap-0.5">
              {title && <h2 className="text-base font-semibold tracking-tight text-balance">{title}</h2>}
              {description && <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>}
            </div>
          )}
          {expanded && action}
        </header>
      )}
      {expanded && (
        <div id={contentId} className="flex flex-col gap-4">
          {children}
        </div>
      )}
    </section>
  )
}

export function Stat({
  label,
  value,
  sub,
  tone = 'default',
  className,
}: {
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  tone?: 'default' | 'primary' | 'debt'
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 rounded-xl bg-muted p-3', className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={cn(
          'truncate font-mono text-base font-semibold tabular-nums',
          tone === 'primary' && 'text-primary',
          tone === 'debt' && 'text-debt',
        )}
      >
        {value}
      </span>
      {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
    </div>
  )
}

const inputCls =
  'h-11 w-full min-w-0 rounded-xl border bg-background px-3 text-base text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/30'

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  className,
  allowEmpty,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  suffix?: string
  className?: string
  allowEmpty?: boolean
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (value === null ? '' : String(value))
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          className={cn(inputCls, 'font-mono tabular-nums', suffix && 'pr-12')}
          value={shown}
          onFocus={(e) => {
            setDraft(shown)
            e.currentTarget.select()
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/,/g, '')
            setDraft(raw)
            if (raw.trim() === '') {
              if (allowEmpty) onChange(null)
              return
            }
            const n = Number(raw)
            if (Number.isFinite(n)) onChange(n)
          }}
          onBlur={() => setDraft(null)}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}

export function TextField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        className={inputCls}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <select id={id} className={cn(inputCls, 'appearance-none')} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex h-11 items-center justify-between gap-3 rounded-xl border bg-background px-3 text-left text-sm"
    >
      <span>{label}</span>
      <span
        className={cn(
          'relative inline-flex h-6 w-10 shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-muted-foreground/30',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-card shadow transition-transform',
            checked ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
            value === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Progress({ value, tone = 'primary', label }: { value: number; tone?: 'primary' | 'debt'; label: string }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
    >
      <div className={cn('h-full rounded-full', tone === 'primary' ? 'bg-primary' : 'bg-debt')} style={{ width: `${v * 100}%` }} />
    </div>
  )
}

export function Row({ label, value, tone }: { label: string; value: React.ReactNode; tone?: 'primary' | 'debt' }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('font-mono font-medium tabular-nums', tone === 'primary' && 'text-primary', tone === 'debt' && 'text-debt')}>
        {value}
      </span>
    </div>
  )
}
