import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { Icon } from './Icon'

export function ThreadMenu({ threadId, archived }: { threadId: string; archived: boolean }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const togglePin = useStore((state) => state.togglePin)
  const pinned = useStore((state) => state.settings.pinnedThreadIds.includes(threadId))
  const regenerateTitle = useStore((state) => state.regenerateTitle)
  const markUnread = useStore((state) => state.markUnread)
  const stopThread = useStore((state) => state.stopThread)
  const unarchive = useStore((state) => state.unarchiveThread)
  const openThread = useStore((state) => state.openThread)

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  const run = (action: () => void | Promise<void>) => {
    setOpen(false)
    void action()
  }

  return (
    <div className="thread-menu" ref={wrap}>
      <button className="icon-button" type="button" title="Thread actions" onClick={() => setOpen((current) => !current)}>
        <Icon name="dots" size={16} />
      </button>
      {open ? (
        <div className="menu">
          <button
            type="button"
            className="menu-item"
            onClick={() =>
              run(() => {
                void togglePin(threadId)
              })
            }
          >
            <Icon name="pin" size={14} />
            {pinned ? 'Unpin from top' : 'Pin to top'}
          </button>
          <button type="button" className="menu-item" onClick={() => run(() => regenerateTitle(threadId))}>
            <Icon name="spark" size={14} />
            Regenerate title
          </button>
          <button type="button" className="menu-item" onClick={() => run(() => markUnread(threadId))}>
            <Icon name="check" size={14} />
            Mark unread
          </button>
          <div className="menu-sep" />
          {archived ? (
            <button
              type="button"
              className="menu-item"
              onClick={() =>
                run(async () => {
                  await unarchive(threadId)
                  await openThread(threadId)
                })
              }
            >
              <Icon name="refresh" size={14} />
              Unarchive
            </button>
          ) : (
            <button type="button" className="menu-item menu-danger" onClick={() => run(() => stopThread())}>
              <Icon name="stop" size={14} />
              Stop and archive
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
}
