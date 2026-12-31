import { useEffect, useRef, useState } from 'react'
import { money } from '../api/client'

export interface DaySales {
  day: string
  orderCount: number
  revenue: number
}

const HEIGHT = 240
const MARGIN = { top: 12, right: 20, bottom: 28, left: 64 }

/** A round number at or above max / 4, so the axis reads 0, 50, 100, ... */
function tickStep(max: number) {
  const rough = Math.max(max, 4) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  return [1, 2, 2.5, 5, 10].map((n) => n * power).find((step) => step >= rough)!
}

const shortDay = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/** Revenue per day. Point at the chart, or focus it and use the arrow keys, to read one day. */
export function SalesLineChart({ days }: { days: DaySales[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const plotWidth = Math.max(1, width - MARGIN.left - MARGIN.right)
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const step = tickStep(Math.max(...days.map((d) => d.revenue)))
  const top = step * 4
  const x = (i: number) => MARGIN.left + (i / (days.length - 1)) * plotWidth
  const y = (value: number) => MARGIN.top + plotHeight * (1 - value / top)
  const line = days.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.revenue)}`).join('')
  const labelEvery = Math.ceil(days.length / Math.max(2, Math.floor(plotWidth / 90)))
  const last = days.length - 1
  const shown = active !== null && active <= last ? active : null

  function point(clientX: number) {
    const left = box.current!.getBoundingClientRect().left
    const index = Math.round(((clientX - left - MARGIN.left) / plotWidth) * last)
    setActive(Math.min(last, Math.max(0, index)))
  }

  return (
    <div ref={box} style={{ position: 'relative' }}>
      <svg
        data-testid="dashboard-sales-chart"
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`Revenue per day, ${shortDay(days[0].day)} to ${shortDay(days[last].day)}. The table below has the numbers.`}
        tabIndex={0}
        style={{ display: 'block' }}
        onPointerMove={(e) => point(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setActive(Math.max(0, (shown ?? days.length) - 1))
          if (e.key === 'ArrowRight') setActive(Math.min(last, (shown ?? -1) + 1))
        }}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(n * step)}
              y2={y(n * step)}
              stroke={n ? 'var(--chart-grid)' : 'var(--chart-axis)'}
            />
            <text x={MARGIN.left - 8} y={y(n * step) + 4} textAnchor="end" className="chart-label">
              {(n * step).toLocaleString()}
            </text>
          </g>
        ))}
        {days.map((d, i) =>
          (last - i) % labelEvery === 0 ? (
            <text key={d.day} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="chart-label">
              {shortDay(d.day)}
            </text>
          ) : null,
        )}
        <path d={`${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} fill="var(--chart-series)" opacity={0.1} />
        <path d={line} fill="none" stroke="var(--chart-series)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {shown !== null && (
          <>
            <line x1={x(shown)} x2={x(shown)} y1={MARGIN.top} y2={y(0)} stroke="var(--chart-axis)" />
            <circle
              cx={x(shown)}
              cy={y(days[shown].revenue)}
              r={5}
              fill="var(--chart-series)"
              stroke="var(--cui-card-bg, var(--bg))"
              strokeWidth={2}
            />
          </>
        )}
      </svg>
      {shown !== null && (
        <div
          data-testid="dashboard-chart-tooltip"
          className="chart-tooltip"
          style={{ top: MARGIN.top, ...(x(shown) > width / 2 ? { right: width - x(shown) + 12 } : { left: x(shown) + 12 }) }}
        >
          <strong>{money(days[shown].revenue)}</strong>
          <div>{days[shown].orderCount} order(s)</div>
          <div className="text-body-secondary">{shortDay(days[shown].day)}</div>
        </div>
      )}
    </div>
  )
}
