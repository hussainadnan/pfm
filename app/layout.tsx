import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, Manrope } from 'next/font/google'
import { ServiceWorkerRegister } from '@/components/sw-register'
import './globals.css'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-mono' })

export const metadata: Metadata = {
  manifest: '/pfm/manifest.webmanifest',
  title: 'PWM - Personal Wealth Management',
  description: 'Personal wealth management: net worth, investments, pension, loans and 20-year projections.',
  generator: 'v0.app',
  applicationName: 'PWM',
  appleWebApp: { capable: true, title: 'PWM', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon-192.png`, sizes: '192x192', type: 'image/png' }],
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/apple-icon.png`,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1f5f3' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1a18' },
  ],
}

const themeScript = `try{var d=JSON.parse(localStorage.getItem('wealthpulse_data_v1')||'{}'),r=document.documentElement,a=d.accent||{};if(d.theme==='dark')r.classList.add('dark');if(a.light)r.dataset.accentLight=a.light;if(a.dark)r.dataset.accentDark=a.dark}catch(e){}`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`bg-background ${manrope.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}
