'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'

export default function BuildsPage() {
  return (
    <div className="empty-state">
      <div className="empty-mark">⌘</div>
      <h2>Pick a build</h2>
      <p className="muted">Choose a build from the list, or start a new one from a recipe.</p>
      <div className="empty-actions">
        <Link className="ghost-button" href="/builds" onClick={(event) => {
          event.preventDefault()
          window.dispatchEvent(new CustomEvent('capy:open-drawer'))
        }}>
          <Icon name="layers" size={15} />
          Browse builds
        </Link>
        <Link className="primary-button" href="/new">
          <Icon name="hammer" size={15} />
          New build
        </Link>
        <button
          className="ghost-button"
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
        >
          <Icon name="search" size={15} />
          Command palette
          <kbd>⌘K</kbd>
        </button>
      </div>
    </div>
  )
}
