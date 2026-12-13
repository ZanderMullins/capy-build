'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { Icon } from './Icon'

export function ThreadMenu({ threadId, archived }: { threadId: string; archived: boolean }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const togglePin = useApp((state) => state.togglePin)
  const pinned = useApp((state) => state.settings.pinnedThreadIds.includes(threadId))
  const regenerateTitle = useApp((state) => state.regenerateTitle)
  const markUnread = useApp((state) => state.markUnread)
  const stopThread = useApp((state) => state.stopThread)
  const unarchive = useApp((state) => state.unarchiveThread)
  const toggleSubscription = useApp((state) => state.toggleSubscription)
  const subscribed = useApp(
    (state) => (state.threads.find((thread) => thread.id === threadId) as any)?.subscribed ?? false,
  )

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
          <button type="button" className="menu-item" onClick={() => run(() => togglePin(threadId))}>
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
          <button
            type="button"
            className="menu-item"
            onClick={() => run(() => toggleSubscription(threadId, Boolean(subscribed)))}
          >
            <Icon name="bell" size={14} />
            {subscribed ? 'Unsubscribe' : 'Subscribe'}
          </button>
          <div className="menu-sep" />
          {archived ? (
            <button
              type="button"
              className="menu-item"
              onClick={() =>
                run(async () => {
                  await unarchive(threadId)
                  router.refresh()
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
