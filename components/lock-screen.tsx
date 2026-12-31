'use client'

import { Fingerprint, LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'
import { biometricSupported, lockNow, unlock, useLockStatus, verifyBiometric, verifyPasscode, registerFailure } from '@/lib/lock'
import { useWealth } from '@/lib/store'

export function LockScreen() {
  const status = useLockStatus()
  const security = useWealth().security
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [bio, setBio] = useState(false)
  useEffect(() => {
    if (status !== 'open') return
    const onHide = () => { if (document.visibilityState === 'hidden') lockNow() }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [status])
  useEffect(() => { biometricSupported().then(setBio) }, [])
  if (status !== 'locked') return null
  const submit = async () => {
    if (code.length !== security.length) return
    if (await verifyPasscode(code, security)) { unlock(); setCode(''); setError('') }
    else { registerFailure(); setCode(''); setError('Incorrect passcode. Please try again.') }
  }
  const biometric = async () => {
    try { if (security.biometricId && await verifyBiometric(security.biometricId)) unlock() }
    catch { setError('Biometric authentication was cancelled or unavailable.') }
  }
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 px-6 backdrop-blur-xl">
    <div className="w-full max-w-xs flex flex-col items-center gap-5 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><LockKeyhole className="size-7" /></div>
      <div><h2 className="text-xl font-semibold">PWM is locked</h2><p className="mt-1 text-sm text-muted-foreground">Enter your passcode to access your wealth dashboard.</p></div>
      <input aria-label="Passcode" type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={security.length} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, security.length))} onKeyDown={e => { if (e.key === 'Enter') void submit() }} className="h-14 w-full rounded-xl border bg-card text-center font-mono text-2xl tracking-[0.6em] outline-none focus:border-primary" />
      <button onClick={() => void submit()} className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground">Unlock</button>
      {bio && security.biometricId && <button onClick={() => void biometric()} className="flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium"><Fingerprint className="size-5" /> Use Face ID / Touch ID</button>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  </div>
}
