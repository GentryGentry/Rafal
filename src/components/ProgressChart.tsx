import { useEffect, useRef, useState } from 'react'
import { formatShortDate } from '../domain/dates'
import { formatNumber, type Point } from '../domain/students'
import type { GoalMetric } from '../domain/types'

const HEIGHT = 190
const PAD = { top: 14, right: 74, bottom: 26, left: 40 }
const LABEL_GAP = 14

/** Jämna steg (1, 2 eller 5 gånger en tiopotens), ungefär fyra stycken. */
function ticksFor(min: number, max: number): number[] {
  const rough = (max - min) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  const first = Math.ceil(min / step)
  const last = Math.floor(max / step)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}

/** Mätvärden över tid mot start- och målvärde, från minst två olika dagar. Tabellen under grafen har samma data för skärmläsare. */
export function ProgressChart({ metric, points }: { metric: GoalMetric; points: Point[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const all = [metric.baseline, metric.target, ...points.map((p) => p.value)]
  const spread = Math.max(...all) - Math.min(...all) || 1
  const min = Math.min(...all) - spread * 0.1
  const max = Math.max(...all) + spread * 0.1
  const times = points.map((p) => Date.parse(p.date))
  const start = times[0]
  const duration = times[times.length - 1] - start

  const plotRight = width - PAD.right
  const plotBottom = HEIGHT - PAD.bottom
  const y = (v: number) => plotBottom - ((v - min) / (max - min)) * (plotBottom - PAD.top)
  // Punkterna får luft mot axeln.
  const x = (t: number) => PAD.left + 14 + ((t - start) / duration) * (plotRight - PAD.left - 24)
  const xy = points.map((p, i) => ({ ...p, cx: x(times[i]), cy: y(p.value) }))

  const targetY = y(metric.target)
  const baselineY = y(metric.baseline)
  // Etiketterna får inte krocka när start och mål ligger nära varandra.
  const direction = baselineY >= targetY ? 1 : -1
  const baselineLabelY = Math.abs(baselineY - targetY) < LABEL_GAP ? targetY + direction * LABEL_GAP : baselineY

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    let nearest = 0
    xy.forEach((p, i) => { if (Math.abs(p.cx - px) <= Math.abs(xy[nearest].cx - px)) nearest = i })
    setHover(nearest)
  }

  const active = hover === null ? undefined : xy[hover]
  const first = xy[0]
  const last = xy[xy.length - 1]

  return (
    <div className="progress-chart" ref={box}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}
          aria-label={`Utveckling i ${metric.unit}: från ${formatNumber(first.value)} till ${formatNumber(last.value)}. Start ${formatNumber(metric.baseline)}, mål ${formatNumber(metric.target)}. Alla värden finns i tabellen nedanför.`}>
          {ticksFor(min, max).map((t) => (
            <g key={t}>
              <line className="chart-grid" x1={PAD.left} x2={plotRight} y1={y(t)} y2={y(t)} />
              <text className="chart-tick" x={PAD.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle">{formatNumber(t)}</text>
            </g>
          ))}
          <line className="chart-baseline" x1={PAD.left} x2={plotRight} y1={baselineY} y2={baselineY} />
          <line className="chart-target" x1={PAD.left} x2={plotRight} y1={targetY} y2={targetY} />
          <text className="chart-label" x={plotRight + 8} y={baselineLabelY} dominantBaseline="middle">Start {formatNumber(metric.baseline)}</text>
          <text className="chart-label strong" x={plotRight + 8} y={targetY} dominantBaseline="middle">Mål {formatNumber(metric.target)}</text>
          {active && <line className="chart-crosshair" x1={active.cx} x2={active.cx} y1={PAD.top} y2={plotBottom} />}
          <polyline className="chart-line" points={xy.map((p) => `${p.cx},${p.cy}`).join(' ')} />
          {xy.map((p, i) => <circle key={p.id} className="chart-point" cx={p.cx} cy={p.cy} r={i === hover ? 6 : 4.5} />)}
          <text className="chart-tick" x={first.cx} y={HEIGHT - 6} textAnchor="start">{formatShortDate(first.date)}</text>
          <text className="chart-tick" x={last.cx} y={HEIGHT - 6} textAnchor="end">{formatShortDate(last.date)}</text>
        </svg>
      )}
      {active && (
        <div className="chart-tooltip" style={{ left: Math.min(Math.max(active.cx, 70), width - 70), top: active.cy < 62 ? active.cy + 14 : active.cy - 56 }}>
          <b>{formatNumber(active.value)}</b> {metric.unit}<span>{formatShortDate(active.date)}</span>
        </div>
      )}
    </div>
  )
}
