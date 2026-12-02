import { CardHeader } from './Ui'

export function ChartCard({ emoji, title, subtitle, children }) {
  return (
    <div className="card flex h-full flex-1 flex-col">
      <CardHeader emoji={emoji} title={title} subtitle={subtitle} />
      <div className="relative min-h-[240px] flex-1">
        <div className="absolute inset-0">{children}</div>
      </div>
    </div>
  )
}

export function Gradient({ id, from = 1, to = 0.55 }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" style={{ stopColor: 'var(--chart-series)', stopOpacity: from }} />
        <stop offset="100%" style={{ stopColor: 'var(--chart-series)', stopOpacity: to }} />
      </linearGradient>
    </defs>
  )
}