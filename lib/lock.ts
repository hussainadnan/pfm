'use client'

import { useSyncExternalStore } from 'react'
import { DEFAULT_SECURITY } from './defaults'
import { updateData, useWealth } from './store'
import type { SecuritySettings } from './types'

const encoder = new TextEncoder()
const PBKDF2_ITERATIONS = 150_000
const LOCKOUT_KEY = 'pwm_lock_attempts'
const FREE_ATTEMPTS = 5

function toBase64(bytes: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

async function hashPasscode(passcode: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(passcode), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt) as BufferSource, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  )
  return toBase64(bits)
}

export async function verifyPasscode(passcode: string, security: SecuritySettings) {
  if (!security.salt || !security.hash) return false
  return (await hashPasscode(passcode, security.salt)) === security.hash
}

export async function savePasscode(passcode: string) {
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
  const hash = await hashPasscode(passcode, salt)
  updateData((d) => ({
    ...d,
    security: { ...d.security, enabled: true, length: passcode.length === 6 ? 6 : 4, salt, hash },
  }))
  unlock()
}

export function removePasscode() {
  updateData((d) => ({ ...d, security: DEFAULT_SECURITY }))
  clearFailures()
}

/* ---------- Session lock state ---------- */

let sessionUnlocked = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function unlock() {
  sessionUnlocked = true
  clearFailures()
  emit()
}

export function lockNow() {
  sessionUnlocked = false
  emit()
}

const noopSubscribe = () => () => {}

export type LockStatus = 'loading' | 'locked' | 'open'

export function useLockStatus(): LockStatus {
  const security = useWealth().security
  const unlocked = useSyncExternalStore(subscribe, () => sessionUnlocked, () => false)
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false)
  if (!hydrated) return 'loading'
  if (!security.enabled || !security.hash) return 'open'
  return unlocked ? 'open' : 'locked'
}

/* ---------- Wrong-attempt lockout (survives reloads) ---------- */

type Attempts = { count: number; until: number }

function readAttempts(): Attempts {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCKOUT_KEY) ?? '')
    return { count: Number(parsed.count) || 0, until: Number(parsed.until) || 0 }
  } catch {
    return { count: 0, until: 0 }
  }
}

export function lockoutUntil() {
  return readAttempts().until
}

/** Records a wrong passcode and returns the time (ms) until which entry is blocked, or 0. */
export function registerFailure() {
  const { count } = readAttempts()
  const next = count + 1
  let until = 0
  if (next % FREE_ATTEMPTS === 0) {
    const seconds = Math.min(30 * 2 ** (next / FREE_ATTEMPTS - 1), 900)
    until = Date.now() + seconds * 1000
  }
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify({ count: next, until }))
  } catch {}
  return until
}

function clearFailures() {
  try {
    localStorage.removeItem(LOCKOUT_KEY)
  } catch {}
}

/* ---------- Face ID / Touch ID (platform authenticator via WebAuthn) ---------- */

export async function biometricSupported() {
  try {
    return (
      typeof window !== 'undefined' &&
      Boolean(window.PublicKeyCredential) &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    )
  } catch {
    return false
  }
}

export async function enrollBiometric() {
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'PWM' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'pwm-owner', displayName: 'PWM' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!credential) throw new Error('Face ID setup was cancelled')
  return toBase64(credential.rawId)
}

export async function verifyBiometric(credentialId: string) {
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: fromBase64(credentialId) as BufferSource, transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60_000,
    },
  })
  return Boolean(assertion)
}
