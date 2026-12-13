/**
 * Capy's mark and one small mascot. The mascot appears only in empty states;
 * the mark is used for the sidebar brand and the app icon.
 */

export function CapyMark({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src="/brand/capy-mark.svg"
      alt=""
      width={size}
      height={size}
      className={className}
      draggable={false}
      aria-hidden="true"
    />
  )
}

/** The signature mark: a warm squircle with the muzzle notch. */
export function CapyCmark({
  size = 22,
  flat = false,
  className = '',
}: {
  size?: number
  flat?: boolean
  className?: string
}) {
  return (
    <span
      className={`cmark ${className}`.trim()}
      data-flat={flat ? 'true' : undefined}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  )
}

export function CapyMascot({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src="/brand/capy-glasses.svg"
      alt=""
      width={size}
      height={size}
      className={className}
      draggable={false}
      aria-hidden="true"
    />
  )
}
