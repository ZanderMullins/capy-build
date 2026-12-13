import type { Metadata, Viewport } from 'next'
import './globals.css'
import './tokens.css'
import './craft.css'
import { ServiceWorker } from '@/components/ServiceWorker'

export const metadata: Metadata = {
  title: 'Capy Build',
  description: 'The builder client for the Capy agent platform.',
  applicationName: 'Capy Build',
}

export const viewport: Viewport = {
  themeColor: '#0b0c0f',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="graphite" data-base="dark">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  )
}
