import { useMemo } from 'react'
import type { UsageSeries } from '@shared/types'
import { dayKey, money } from '../lib/format'

interface Bucket {
  day: string
  dollars: number
  llm: number
  vm: number
  image: number
}

export function toBuckets(series: UsageSeries | null): Bucket[] {
  if (!series) return []
  const byDay = new Map<string, Bucket>()
  for (const item of series.items) {
    const day = dayKey(item.start)
    const bucket = byDay.get(day) ?? { day, dollars: 0, llm: 0, vm: 0, image: 0 }
    bucket.llm += item.llmDollars
    bucket.vm += item.vmDollars
    bucket.image += item.imageDollars
    bucket.dollars += item.billedDollars
    byDay.set(day, bucket)
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
}

export function SpendChart({ series, threshold }: { series: UsageSeries | null; threshold: number }) {
  const buckets = useMemo(() => toBuckets(series), [series])
  const dailyPeak = Math.max(...buckets.map((bucket) => bucket.dollars), 0.01)
  const peak = Math.max(threshold, dailyPeak)

  if (!buckets.length) {
    return <div className="chart-empty">No spend recorded in this window yet.</div>
  }

  return (
    <div className="chart">
      <div className="chart-bars">
        {buckets.map((bucket) => {
          const height = Math.max(2, (bucket.dollars / peak) * 100)
          const vmShare = bucket.dollars > 0 ? bucket.vm / bucket.dollars : 0
          return (
            <div className="chart-col" key={bucket.day} title={`${bucket.day}: ${money(bucket.dollars)}`}>
              <div className="chart-bar" style={{ height: `${height}%` }}>
                <div className="chart-vm" style={{ height: `${vmShare * 100}%` }} />
              </div>
              <span className="chart-tick">{bucket.day.slice(5)}</span>
            </div>
          )
        })}
      </div>
      <div className="chart-legend">
        <span>
          <i className="swatch swatch-llm" /> model + image
        </span>
        <span>
          <i className="swatch swatch-vm" /> machine time
        </span>
        <span className="muted">
          peak day {money(dailyPeak)} · alert line {money(threshold)}
        </span>
      </div>
    </div>
  )
}
