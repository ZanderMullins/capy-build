'use client'

/**
 * The inner capybara: a hand-drawn SVG mascot, themed with CSS variables so it
 * inherits the accent of the current skin. Every surface that used a ⌘ glyph now
 * gets a face instead.
 */

export type CapyMood = 'idle' | 'work' | 'sleep' | 'happy' | 'think'

interface CapybaraProps {
  size?: number
  mood?: CapyMood
  /** Adds the little breathing + blink loop. */
  alive?: boolean
  className?: string
  title?: string
}

export function Capybara({ size = 40, mood = 'idle', alive = true, className, title }: CapybaraProps) {
  const sleeping = mood === 'sleep'
  const happy = mood === 'happy'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      className={`capy${alive ? ' capy-alive' : ''}${className ? ` ${className}` : ''}`}
      data-mood={mood}
    >
      {title ? <title>{title}</title> : null}

      {/* ears */}
      <ellipse cx="17" cy="20" rx="6.2" ry="5.6" fill="var(--capy-fur-dark)" />
      <ellipse cx="47" cy="20" rx="6.2" ry="5.6" fill="var(--capy-fur-dark)" />
      <ellipse cx="17.4" cy="20.4" rx="3.1" ry="2.7" fill="var(--capy-ear-inner)" opacity="0.75" />
      <ellipse cx="46.6" cy="20.4" rx="3.1" ry="2.7" fill="var(--capy-ear-inner)" opacity="0.75" />

      {/* head */}
      <path
        d="M32 11.5c-11.6 0-19.6 7.3-19.6 17.9 0 10.9 7.6 19.1 19.6 19.1s19.6-8.2 19.6-19.1c0-10.6-8-17.9-19.6-17.9z"
        fill="var(--capy-fur)"
      />

      {/* muzzle */}
      <ellipse cx="32" cy="37.4" rx="13.2" ry="9.4" fill="var(--capy-muzzle)" />
      <ellipse cx="32" cy="34.6" rx="10.4" ry="6.2" fill="var(--capy-fur-light)" opacity="0.45" />

      {/* eyes */}
      {happy ? (
        <>
          <path d="M21.6 28.6c1.5-2 4.1-2 5.6 0" stroke="var(--capy-ink)" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M36.8 28.6c1.5-2 4.1-2 5.6 0" stroke="var(--capy-ink)" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </>
      ) : sleeping ? (
        <>
          <path d="M21.8 29.2c1.4 1.4 4 1.4 5.4 0" stroke="var(--capy-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M36.8 29.2c1.4 1.4 4 1.4 5.4 0" stroke="var(--capy-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <ellipse cx="24.4" cy="28.4" rx="2.5" ry="2.8" fill="var(--capy-ink)" className="capy-eye" />
          <ellipse cx="39.6" cy="28.4" rx="2.5" ry="2.8" fill="var(--capy-ink)" className="capy-eye" />
          <circle cx="25.4" cy="27.3" r="0.9" fill="var(--capy-fur-light)" opacity="0.9" />
          <circle cx="40.6" cy="27.3" r="0.9" fill="var(--capy-fur-light)" opacity="0.9" />
        </>
      )}

      {/* nose + mouth */}
      <path d="M29.2 34.6h5.6a1.7 1.7 0 0 1 0 3.4h-5.6a1.7 1.7 0 0 1 0-3.4z" fill="var(--capy-ink)" opacity="0.9" />
      <path
        d={happy ? 'M28.4 41.4c2 2.1 5.2 2.1 7.2 0' : 'M32 39.6v1.8M29.6 42c1.4 1.2 3.4 1.2 4.8 0'}
        stroke="var(--capy-ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.8"
      />

      {/* blush */}
      <ellipse cx="18.6" cy="34.8" rx="3.4" ry="2.1" fill="var(--accent-2)" opacity="0.22" />
      <ellipse cx="45.4" cy="34.8" rx="3.4" ry="2.1" fill="var(--accent-2)" opacity="0.22" />

      {mood === 'work' ? (
        <g>
          <rect x="20" y="44.5" width="24" height="11" rx="2.2" fill="var(--capy-ink)" opacity="0.92" />
          <rect x="21.8" y="46.2" width="20.4" height="7.6" rx="1.2" fill="var(--accent)" opacity="0.9" />
          <path d="M18 56.6h28" stroke="var(--capy-ink)" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        </g>
      ) : null}

      {sleeping ? (
        <g fill="var(--capy-ink)" opacity="0.55" className="capy-zzz">
          <text x="46" y="18" fontSize="9" fontWeight="700">
            z
          </text>
          <text x="52" y="11" fontSize="6.5" fontWeight="700">
            z
          </text>
        </g>
      ) : null}
    </svg>
  )
}

export function CapyMark({ size = 34, title }: { size?: number; title?: string }) {
  return <Capybara size={size} mood="idle" title={title} />
}
