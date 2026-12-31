import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
  return {
    name: 'PWM - Personal Wealth Management',
    short_name: 'PWM',
    description: 'Personal wealth management dashboard',
    start_url: `${base}/`,
    display: 'standalone',
    background_color: '#f1f5f3',
    theme_color: '#f1f5f3',
    icons: [
      { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png' },
    ],
  }
}

export const dynamic = "force-static";
import type { MetadataRoute } from 'next'
