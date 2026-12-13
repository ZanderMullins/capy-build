import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Capy Build',
    short_name: 'Capy Build',
    description: 'The builder client for the Capy agent platform.',
    start_url: '/builds',
    display: 'standalone',
    orientation: 'any',
    background_color: '#07090f',
    theme_color: '#07090f',
    categories: ['developer', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'New build', url: '/new' },
      { name: 'Token armor', url: '/armor' },
      { name: 'Issues', url: '/issues' },
    ],
  }
}
