'use client'

import { Check, Download, RefreshCw, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NumberField, Panel } from '@/components/kit'
import { biometricSupported, enrollBiometric, removePasscode, savePasscode } from '@/lib/lock'
import { refreshFx } from '@/lib/live'
import { replaceData, resetData, updateData, useWealth } from '@/lib/store'
import { ACCENTS, swatchColor } from '@/lib/themes'
import { cn } from '@/lib/utils'

export function DataSection() {
  const data = useWealth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [passcode, setPasscode] = useState('')
  const [confirmCode, setConfirmCode] = useState('')
  const [bioAvailable, setBioAvailable] = useState(false)
  useEffect(() => { biometricSupported().then(setBioAvailable) }, [])

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pwm-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Backup exported')
  }

  const importJson = async (file: File) => {
    try {
      replaceData(JSON.parse(await file.text()))
      setMsg('Backup restored')
    } catch {
      setMsg('That file is not a valid backup')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Appearance" description="Pick a colour for each mode. The one for the mode you are in applies right away.">
        <div role="radiogroup" aria-label="Theme mode" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={data.theme === mode}
              onClick={() => updateData((d) => ({ ...d, theme: mode }))}
              className={cn(
                'h-10 rounded-lg text-sm font-medium transition-colors',
                data.theme === mode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
              )}
            >
              {mode === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
        {(['light', 'dark'] as const).map((mode) => (
          <fieldset key={mode} className="flex flex-col gap-2">
            <legend className="mb-2 text-xs font-medium text-muted-foreground">
              {mode === 'light' ? 'Light mode colour' : 'Dark mode colour'}
            </legend>
            <div role="radiogroup" aria-label={`${mode} mode colour`} className="grid grid-cols-3 gap-2">
              {ACCENTS.map((a) => {
                const selected = data.accent[mode] === a.id
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateData((d) => ({ ...d, accent: { ...d.accent, [mode]: a.id } }))}
                    className={cn(
                      'flex h-11 items-center gap-2 rounded-xl border px-2.5 text-sm font-medium transition-colors',
                      selected ? 'border-primary bg-muted' : 'border-border',
                    )}
                  >
                    <span
                      className="flex size-5 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: swatchColor(a, mode) }}
                      aria-hidden
                    >
                      {selected && <Check className="size-3 text-white" />}
                    </span>
                    {a.label}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </Panel>

      <Panel title="Sections" description="Forms and tables can fold away to keep screens short, or always stay open.">
        <div role="radiogroup" aria-label="Section layout" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(['foldable', 'expanded'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={data.ui.panels === mode}
              onClick={() => updateData((d) => ({ ...d, ui: { ...d.ui, panels: mode } }))}
              className={cn(
                'h-10 rounded-lg text-sm font-medium transition-colors',
                data.ui.panels === mode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
              )}
            >
              {mode === 'foldable' ? 'Foldable' : 'Always show'}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="Exchange rates"
        description={data.fx.updatedAt ? `Updated ${new Date(data.fx.updatedAt).toLocaleString()}` : 'Using baseline rates'}
        action={
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setLoading(true)
              try {
                await refreshFx()
                setMsg('Live FX rates fetched')
              } catch {
                setMsg('Could not fetch FX rates')
              } finally {
                setLoading(false)
              }
            }}
            className="flex h-10 items-center gap-2 rounded-xl bg-muted px-3 text-sm font-medium disabled:opacity-50"
          >
            <RefreshCw className={cn('size-4', loading && 'animate-spin')} aria-hidden />
            Live
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="1 USD in KRW"
            value={data.fx.usdKrw}
            onChange={(v) => updateData((d) => ({ ...d, fx: { ...d.fx, usdKrw: v ?? 0 } }))}
          />
          <NumberField
            label="1 PKR in KRW"
            value={data.fx.pkrKrw}
            onChange={(v) => updateData((d) => ({ ...d, fx: { ...d.fx, pkrKrw: v ?? 0 } }))}
          />
        </div>
      </Panel>

      <Panel title="Backup & restore" description="Everything stays on this device. Export a JSON backup to keep it safe.">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
          >
            <Download className="size-4" aria-hidden />
            Export backup
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold"
          >
            <Upload className="size-4" aria-hidden />
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Backup file"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importJson(f)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all data to defaults? This cannot be undone.')) {
                resetData()
                setMsg('Reset to defaults')
              }
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-destructive"
          >
            <RotateCcw className="size-4" aria-hidden />
            Reset to defaults
          </button>
        </div>
        {msg && (
          <p role="status" className="text-center text-xs text-muted-foreground">
            {msg}
          </p>
        )}
      </Panel>

      <p className="px-2 text-center text-xs leading-relaxed text-muted-foreground">
        On iPhone: open in Safari, tap Share, then Add to Home Screen to install PWM as an app.
      </p>
    </div>
  )
}
