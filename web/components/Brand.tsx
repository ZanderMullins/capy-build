/**
 * Capy's own mascot, used as the visual anchor of the client.
 * Assets live in /public/brand and belong to Capy — this is a community client.
 */

export function CapyMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src="/brand/capy-mark.svg"
      alt="Capy"
      width={size}
      height={size}
      className={`capy-mark-img ${className}`}
      draggable={false}
    />
  )
}

export type CapyFace = 'captain' | 'glasses' | 'detective' | 'scientist'

const FACES: Record<CapyFace, string> = {
  captain: '/brand/capy-captain.svg',
  glasses: '/brand/capy-glasses.svg',
  detective: '/brand/capy-detective.svg',
  scientist: '/brand/capy-scientist.svg',
}

export function CapyFaceImg({ face = 'captain', size = 24, className = '' }: { face?: CapyFace; size?: number; className?: string }) {
  return (
    <img
      src={FACES[face]}
      alt=""
      width={size}
      height={size}
      className={`capy-face ${className}`}
      draggable={false}
    />
  )
}

export function CapyArt({ className = '' }: { className?: string }) {
  return <img src="/brand/capy-hanging.webp" alt="A capybara hanging on to the build" className={`capy-art ${className}`} draggable={false} />
}
