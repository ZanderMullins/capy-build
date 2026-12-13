export function RowSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div className="sk-row" key={index}>
          <span className="sk" style={{ width: 18, height: 18, borderRadius: 4, flex: 'none' }} />
          <span className="sk" style={{ width: `${52 - index * 6}%` }} />
          <span className="sk" style={{ width: 56, marginLeft: 'auto', flex: 'none' }} />
        </div>
      ))}
    </div>
  )
}

export function MessagesSkeleton() {
  return (
    <div className="tx-inner" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div className="sk-block" key={row}>
          <span className="sk" style={{ width: 96, height: 8 }} />
          <span className="sk" style={{ width: `${74 - row * 10}%` }} />
          <span className="sk" style={{ width: `${56 + row * 8}%` }} />
        </div>
      ))}
    </div>
  )
}

export function CardSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="cards" aria-hidden="true">
      {Array.from({ length: cards }, (_, index) => (
        <div className="card" key={index}>
          <span className="sk" style={{ width: '42%', height: 14 }} />
          <span className="sk" style={{ width: '86%' }} />
          <span className="sk" style={{ width: '64%' }} />
        </div>
      ))}
    </div>
  )
}
