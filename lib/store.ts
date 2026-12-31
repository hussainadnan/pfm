'use client'

import { useSyncExternalStore } from 'react'
import { DEFAULT_DATA, STORAGE_KEY } from './defaults'
import { applyTheme } from './themes'
import type { WealthData } from './types'

type Listener = () => void

const listeners = new Set<Listener>()
let cache: WealthData | null = null

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function deepMerge<T>(base: T, incoming: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(incoming)) {
    if (incoming === undefined) return base
    if (Array.isArray(base)) return (Array.isArray(incoming) ? incoming : base) as T
    if (typeof incoming === typeof base || base === null) return incoming as T
    return base
  }
  const out: Record<string, unknown> = { ...base }
  for (const key of Object.keys(base)) {
    out[key] = deepMerge((base as Record<string, unknown>)[key], incoming[key])
  }
  return out as T
}

function read(): WealthData {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    cache = raw ? deepMerge(DEFAULT_DATA, JSON.parse(raw)) : DEFAULT_DATA
  } catch {
    cache = DEFAULT_DATA
  }
  return cache
}

function write(next: WealthData) {
  cache = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {}
  applyTheme(next)
  listeners.forEach((l) => l())
}

export function updateData(updater: (prev: WealthData) => WealthData) {
  const prev = read()
  const next = updater(prev)
  if (next === prev) return
  write(next)
}

/** A backup never carries a passcode: the lock on this device is kept. */
export function replaceData(incoming: unknown) {
  const current = read()
  write({ ...deepMerge(DEFAULT_DATA, incoming), security: current.security })
}

export function resetData(keepSecurity = true) {
  write(keepSecurity ? { ...DEFAULT_DATA, security: read().security } : DEFAULT_DATA)
}

function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useWealth(): WealthData {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_DATA)
}

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}
