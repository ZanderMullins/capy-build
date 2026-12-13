'use client'

import { CapyFaceImg, type CapyFace } from './Brand'

export function PageHeader({
  face,
  title,
  subtitle,
  children,
}: {
  face: CapyFace
  title: string
  subtitle: string
  children?: React.ReactNode
}) {
  return (
    <header className="page-head">
      <div className="page-head-main">
        <span className="page-face">
          <CapyFaceImg face={face} size={40} />
        </span>
        <div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
      </div>
      {children ? <div className="page-actions">{children}</div> : null}
    </header>
  )
}

export function EmptyNote({ face, title, body }: { face: CapyFace; title: string; body: string }) {
  return (
    <div className="empty-note">
      <span className="empty-note-face">
        <CapyFaceImg face={face} size={44} />
      </span>
      <strong>{title}</strong>
      <span className="muted small">{body}</span>
    </div>
  )
}
