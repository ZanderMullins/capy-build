export function ThreadSkeleton() {
  return (
    <div className="skeleton-list">
      {[0, 1, 2].map((row) => (
        <div className="skeleton-row" key={row} style={{ animationDelay: `${row * 120}ms` }}>
          <span className="skeleton-bar" style={{ width: '62%' }} />
          <span className="skeleton-bar skeleton-dim" style={{ width: '38%' }} />
        </div>
      ))}
    </div>
  )
}

export function MessagesSkeleton() {
  return (
    <div className="skeleton-messages">
      {[0, 1, 2].map((row) => (
        <div className="skeleton-block" key={row} style={{ animationDelay: `${row * 140}ms` }}>
          <span className="skeleton-bar" style={{ width: `${68 - row * 12}%` }} />
          <span className="skeleton-bar skeleton-dim" style={{ width: `${44 + row * 9}%` }} />
        </div>
      ))}
    </div>
  )
}
