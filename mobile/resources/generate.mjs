#!/usr/bin/env node
/**
 * Renders the Capy mark into the icon and splash sizes both platforms expect.
 * Source art lives in ../web/public/brand so the mobile app cannot drift from the web one.
 */
import { readFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const source = join(here, '..', '..', 'web', 'public', 'brand', 'capy-mark.svg')
const svg = readFileSync(source)
const icons = join(here, '..', 'android', 'app', 'src', 'main', 'res', 'mipmap')

const ANDROID = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
}

mkdirSync(icons, { recursive: true })
for (const [bucket, size] of Object.entries(ANDROID)) {
  const dir = join(icons, bucket)
  mkdirSync(dir, { recursive: true })
  await sharp(svg).resize(size, size).png().toFile(join(dir, 'ic_launcher.png'))
  await sharp(svg).resize(size, size).png().toFile(join(dir, 'ic_launcher_foreground.png'))
}

await sharp({
  create: { width: 2732, height: 2732, channels: 4, background: '#fdf4e2' },
})
  .composite([{ input: await sharp(svg).resize(900, 900).toBuffer(), gravity: 'center' }])
  .png()
  .toFile(join(here, 'splash.png'))

await sharp(svg).resize(1024, 1024).png().toFile(join(here, 'icon-1024.png'))
await sharp(svg).resize(192, 192).png().toFile(join(here, '..', 'www', 'capy.png'))

console.log('mobile icons and splash written')
