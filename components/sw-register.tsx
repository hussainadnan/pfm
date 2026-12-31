'use client'

import { useEffect } from 'react'

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register(`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/sw.js`, { scope: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/` }).catch(() => {})
  }, [])
  return null
}
