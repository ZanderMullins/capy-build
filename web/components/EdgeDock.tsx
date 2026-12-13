'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { Icon } from './Icon'

export type Pod = {
  key: string
  icon: string
  label: string
  href?: string
  active?: boolean
  face?: string
  render?: () => React.ReactNode
}

function PodButton({ pod }: { pod: Pod }) {
  const inner = (
    <>
      {pod.face ? <img className="pod-face" src={pod.face} alt="" draggable={false} /> : <Icon name={pod.icon} size={18} />}
      <span className="pod-pop-label">{pod.label}</span>
    </>
  )
  if (pod.href) {
    return (
      <Link className={`pod${pod.active ? ' pod-on' : ''}`} href={pod.href} aria-label={pod.label}>
        {inner}
      </Link>
    )
  }
  return (
    <button className={`pod${pod.active ? ' pod-on' : ''}`} type="button" aria-label={pod.label}>
      {inner}
    </button>
  )
}

export function EdgeDock({ side, pods, title }: { side: 'left' | 'right'; pods: Pod[]; title?: string }) {
  const [open, setOpen] = useState<string | null>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return undefined
    const close = () => setOpen(null)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div className={`dock dock-${side}`} role="navigation" aria-label={title ?? `${side} dock`}>
      {pods.map((pod) => {
        const content = pod.render?.()
        const isOpen = open === pod.key
        return (
          <div
            className={`pod-wrap${isOpen ? ' pod-open' : ''}`}
            key={pod.key}
            onPointerEnter={() => content && setOpen(pod.key)}
            onPointerLeave={() => content && setOpen((current) => (current === pod.key ? null : current))}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {content ? (
              <button
                className={`pod${pod.active ? ' pod-on' : ''}`}
                type="button"
                aria-label={pod.label}
                aria-expanded={isOpen}
                aria-controls={`${id}-${pod.key}`}
                onClick={() => setOpen((current) => (current === pod.key ? null : pod.key))}
              >
                <Icon name={pod.icon} size={18} />
                <span className="pod-pop-label">{pod.label}</span>
              </button>
            ) : (
              <PodButton pod={pod} />
            )}
            {content ? (
              <div className="pod-pop" id={`${id}-${pod.key}`} role="dialog" aria-label={pod.label}>
                <div className="pod-pop-head">
                  <span>{pod.label}</span>
                  {pod.href ? (
                    <Link className="pod-pop-more" href={pod.href}>
                      open <Icon name="arrow" size={12} />
                    </Link>
                  ) : null}
                </div>
                <div className="pod-pop-body">{content}</div>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
