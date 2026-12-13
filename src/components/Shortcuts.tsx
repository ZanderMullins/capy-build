const ROWS: Array<[string, string]> = [
  ['Command palette', 'Ctrl / ⌘ + K'],
  ['New build', 'Ctrl / ⌘ + N'],
  ['Spend & routing', 'Ctrl / ⌘ + Shift + $'],
  ['Send message', 'Enter'],
  ['Newline in composer', 'Shift + Enter'],
  ['Close palette or sheet', 'Esc'],
  ['Shortcut sheet', '?'],
]

export function Shortcuts({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <h2>Keyboard</h2>
        {ROWS.map(([label, keys]) => (
          <div className="sheet-row" key={label}>
            <span>{label}</span>
            <span>{keys.split(' + ').map((key) => <kbd key={key}>{key}</kbd>)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
