'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/lib/store'
import { PageHeader } from '@/components/PageHeader'
import { EmptyNote } from '@/components/PageHeader'

export default function DocksPage() {
  const [docks, setDocks] = useState<any[] | null>(null)
  const toast = useApp((state) => state.toast)

  useEffect(() => {
    fetch('/api/capy/docks')
      .then((response) => response.json())
      .then((body) => setDocks(body.items ?? []))
      .catch(() => {
        setDocks([])
        toast('bad', 'Docks unavailable', 'This key may not be able to read organization docks.')
      })
  }, [toast])

  return (
    <section className="page">
      <PageHeader
        face="glasses"
        title="Machines"
        subtitle="Docks are your own computers and pools. Threads placed on one never leave your network."
      />

      {docks === null ? (
        <div className="list-note">Reading docks…</div>
      ) : docks.length ? (
        <div className="addon-list">
          {docks.map((dock) => (
            <div className="model-row" key={dock.id ?? dock.name}>
              <div className="model-main">
                <strong>{dock.name ?? dock.label ?? 'dock'}</strong>
                <span className="muted small">{dock.pool_name ?? (dock.online ? 'online' : 'offline')}</span>
              </div>
              <div className="model-chips">
                <span className={dock.online ? 'tag tag-on' : 'tag'}>{dock.online ? 'online' : 'offline'}</span>
                {dock.supports_snapshots ? <span className="tag">snapshots</span> : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyNote
          face="glasses"
          title="No docks yet"
          body="Pair a computer with the Capy dock and it will show up here, ready to run builds on your own hardware."
        />
      )}
    </section>
  )
}
