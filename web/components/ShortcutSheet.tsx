'use client'

import { Icon } from './Icon'

const GROUPS: Array<{ title: string; items: Array<{ label: string; keys: string[] }> }> = [
  {
    title: 'Global',
    items: [
      { label: 'Command palette', keys: ['⌘', 'K'] },
      { label: 'Shortcut sheet', keys: ['?'] },
      { label: 'Focus the composer', keys: ['/'] },
      { label: 'Close anything open', keys: ['Esc'] },
    ],
  },
  {
    title: 'Lists',
    items: [
      { label: 'Move down', keys: ['j'] },
      { label: 'Move up', keys: ['k'] },
      { label: 'Open the row', keys: ['↵'] },
      { label: 'First / last', keys: ['Home', 'End'] },
    ],
  },
  {
    title: 'Composer',
    items: [
      { label: 'Send', keys: ['↵'] },
      { label: 'New line', keys: ['⇧', '↵'] },
      { label: 'Commands', keys: ['/'] },
    ],
  },
]

export function ShortcutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onMouseDown={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <h2>Keyboard shortcuts</h2>
          <button className="btn-icon" style={{ marginLeft: 'auto' }} type="button" onClick={onClose} aria-label="Close">
            <Icon name="x" size={14} />
          </button>
        </div>
        <div className="sheet-body">
          {GROUPS.map((group) => (
            <div className="shortcut-group" key={group.title}>
              <h3>{group.title}</h3>
              {group.items.map((item) => (
                <div className="shortcut" key={item.label}>
                  <span>{item.label}</span>
                  <span>
                    {item.keys.map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
