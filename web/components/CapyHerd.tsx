'use client'

const FACES = [
  '/brand/capy-captain.svg',
  '/brand/capy-glasses.svg',
  '/brand/capy-detective.svg',
  '/brand/capy-scientist.svg',
  '/brand/capy-mark.svg',
]

const HERD = [
  { left: 6, top: 18, size: 210, face: 0, drift: 34, dur: 62, delay: 0, opacity: 0.1 },
  { left: 78, top: 8, size: 150, face: 1, drift: -26, dur: 74, delay: -12, opacity: 0.08 },
  { left: 62, top: 62, size: 260, face: 2, drift: 22, dur: 88, delay: -30, opacity: 0.07 },
  { left: 18, top: 74, size: 170, face: 3, drift: -18, dur: 70, delay: -8, opacity: 0.09 },
  { left: 52, top: 58, size: 240, face: 4, drift: 14, dur: 96, delay: -46, opacity: 0.03 },
  { left: 90, top: 44, size: 120, face: 0, drift: -14, dur: 58, delay: -22, opacity: 0.1 },
  { left: 30, top: 6, size: 96, face: 1, drift: 16, dur: 66, delay: -38, opacity: 0.09 },
]

export function CapyHerd() {
  return (
    <div className="herd" aria-hidden="true">
      <div className="herd-grain" />
      {HERD.map((capy, index) => (
        <img
          key={index}
          src={FACES[capy.face]}
          alt=""
          className="herd-capy"
          draggable={false}
          style={{
            left: `${capy.left}%`,
            top: `${capy.top}%`,
            width: capy.size,
            height: capy.size,
            opacity: capy.opacity,
            animationDuration: `${capy.dur}s`,
            animationDelay: `${capy.delay}s`,
            ['--drift' as string]: `${capy.drift}px`,
          }}
        />
      ))}
      <div className="herd-paws" />
    </div>
  )
}
