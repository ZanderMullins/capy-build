import type { SVGProps } from 'react'

const PATHS: Record<string, string> = {
  plus: 'M12 5v14M5 12h14',
  hammer: 'M14 3l7 7-3 3-7-7 3-3zM10 7L3 14v7h7l7-7',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  gauge: 'M4 18a8 8 0 1 1 16 0M12 14l4-4',
  palette: 'M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 2 2 0 0 1 1.4-3.4H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3zM7.5 8.5h.01M11 6.5h.01M7 12.5h.01',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4 1.7 1.7 0 0 0-1.6 1z',
  send: 'M4 12l16-8-6 16-3-6-7-2z',
  stop: 'M7 7h10v10H7z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  external: 'M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  check: 'M4 12l5 5L20 6',
  x: 'M6 6l12 12M18 6L6 18',
  chevron: 'M9 6l6 6-6 6',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M17.7 6.3l-2.8 2.8M9.1 14.9l-2.8 2.8',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM4 7.5l8 4.5 8-4.5M12 12v9',
  key: 'M14 7a4 4 0 1 0-3.5 4L4 17v3h3l1-1v-2h2v-2h2l1.5-1.5',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  play: 'M7 4l13 8-13 8V4z',
  code: 'M8 6l-5 6 5 6M16 6l5 6-5 6',
  file: 'M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8l-5-5zM13 3v5h5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  pin: 'M12 3l2.6 5.8 6.4.7-4.8 4.3 1.3 6.2-5.5-3.2-5.5 3.2 1.3-6.2L3 9.5l6.4-.7L12 3z',
  keyboard: 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M7 14h10',
  dots: 'M12 6h.01M12 12h.01M12 18h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-9z',
  users: 'M16 20v-1.6a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 9.4a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM21 20v-1.6a4 4 0 0 0-3-3.9M16.5 3.3a4 4 0 0 1 0 7.4',
  shield: 'M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6l7-3z',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  check2: 'M4 12l5 5L20 6',
  pencil: 'M4 20h4l10-10-4-4L4 16v4zM14 6l4 4',
  clipboard: 'M9 4h6v3H9zM8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2M9 13h4',
  folder: 'M3 7a1 1 0 0 1 1-1h4l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z',
  paperclip: 'M20 11l-8.4 8.4a5 5 0 0 1-7.1-7.1L13 3.8a3.4 3.4 0 0 1 4.8 4.8l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M9.5 9.5h3.2a1.8 1.8 0 0 1 0 3.6H9.5M9.5 13.1h4',
}

interface IconProps extends SVGProps<SVGSVGElement> {
  name: keyof typeof PATHS | string
  size?: number
}

export function Icon({ name, size = 18, ...rest }: IconProps) {
  const d = PATHS[name] ?? PATHS.cube
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={d} />
    </svg>
  )
}
