'use client'

const WANDERERS = [
  { face: '/brand/capy-captain.svg', size: 92, dur: 64, delay: 0, bottom: 34, flip: false },
  { face: '/brand/capy-glasses.svg', size: 70, dur: 82, delay: -22, bottom: 58, flip: true },
  { face: '/brand/capy-scientist.svg', size: 58, dur: 104, delay: -58, bottom: 20, flip: false },
]

const LEAVES = [
  { left: 14, top: 22, dur: 34, delay: 0, size: 14 },
  { left: 72, top: 12, dur: 46, delay: -12, size: 11 },
  { left: 46, top: 8, dur: 40, delay: -28, size: 9 },
  { left: 88, top: 42, dur: 52, delay: -6, size: 12 },
]

function Reeds({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 140 200" aria-hidden="true">
      <g stroke="#4d6a30" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M14 200 C 10 150, 20 108, 8 66" />
        <path d="M26 200 C 30 146, 20 104, 32 58" />
        <path d="M38 200 C 34 156, 44 116, 36 84" />
        <path d="M52 200 C 58 142, 48 96, 58 44" />
        <path d="M66 200 C 62 150, 72 112, 64 72" />
        <path d="M80 200 C 86 148, 76 100, 88 52" />
        <path d="M94 200 C 90 154, 100 118, 92 88" />
        <path d="M110 200 C 116 152, 106 110, 118 62" />
        <path d="M124 200 C 120 160, 130 124, 122 96" />
      </g>
      <g fill="#6f8d46" opacity="0.95">
        <ellipse cx="9" cy="62" rx="4.5" ry="17" transform="rotate(-7 9 62)" />
        <ellipse cx="33" cy="54" rx="4.5" ry="18" transform="rotate(6 33 54)" />
        <ellipse cx="58" cy="40" rx="5" ry="18" transform="rotate(-5 58 40)" />
        <ellipse cx="89" cy="48" rx="4.5" ry="17" transform="rotate(5 89 48)" />
        <ellipse cx="119" cy="58" rx="4.5" ry="16" transform="rotate(-4 119 58)" />
      </g>
      <g fill="#8b5c2c">
        <rect x="54.5" y="16" width="7" height="26" rx="3.5" transform="rotate(-4 58 29)" />
        <rect x="85.5" y="24" width="6" height="24" rx="3" transform="rotate(4 88 36)" />
        <rect x="5.5" y="38" width="6" height="22" rx="3" transform="rotate(-6 8 49)" />
      </g>
    </svg>
  )
}

export function CapyScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-sky">
        <span className="sun" />
        <span className="sun-haze" />
        <span className="cloud cloud-1" />
        <span className="cloud cloud-2" />
      </div>

      <div className="scene-hills">
        <span className="hill hill-far" />
        <span className="hill hill-mid" />
        <span className="hill hill-near" />
      </div>

      <div className="scene-water">
        <span className="water-shine" />
        <span className="ripple ripple-1" />
        <span className="ripple ripple-2" />
        <span className="ripple ripple-3" />
        <span className="ripple ripple-4" />
      </div>

      <div className="scene-bank">
        <div className="bank-edge" />
        <div className="wanderers">
          {WANDERERS.map((capy, index) => (
            <img
              key={index}
              src={capy.face}
              alt=""
              draggable={false}
              className={`wanderer${capy.flip ? ' wanderer-flip' : ''}`}
              style={{
                width: capy.size,
                bottom: capy.bottom,
                animationDuration: `${capy.dur}s`,
                animationDelay: `${capy.delay}s`,
              }}
            />
          ))}
        </div>
        <div className="bank-grass" />
      </div>

      <Reeds className="reeds reeds-left" />
      <Reeds className="reeds reeds-right" />

      <div className="leaves">
        {LEAVES.map((leaf, index) => (
          <span
            key={index}
            className="leaf"
            style={{
              left: `${leaf.left}%`,
              top: `${leaf.top}%`,
              width: leaf.size,
              height: leaf.size,
              animationDuration: `${leaf.dur}s`,
              animationDelay: `${leaf.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
