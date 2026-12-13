import type { Metadata, Viewport } from 'next'
import './globals.css'
import './responsive.css'
import './world.css'
import { ServiceWorker } from '@/components/ServiceWorker'

export const metadata: Metadata = {
  title: 'Capy Build',
  description: 'The builder client for the Capy agent platform.',
}

export const viewport: Viewport = {
  themeColor: '#07090f',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="midnight" data-base="dark" data-density="comfortable">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  )
}
