export const tooltipProps = {
    cursor: { fill: 'rgb(var(--accent-500) / 0.08)' },
    contentStyle: {
      backgroundColor: 'var(--chart-tooltip-bg)',
      border: '1px solid var(--chart-tooltip-border)',
      borderRadius: '0.75rem',
      color: 'var(--chart-tooltip-text)',
      boxShadow: '0 8px 24px -8px rgb(0 0 0 / 0.25)',
      padding: '8px 12px',
    },
    labelStyle: { color: 'var(--chart-tooltip-text)', fontWeight: 600 },
    itemStyle: { color: 'var(--chart-tooltip-text)' },
  }
  
  export const axisProps = {
    stroke: 'transparent',
    tick: { fill: 'var(--chart-axis)', fontSize: 12 },
    tickLine: false,
    axisLine: false,
  }
  
  export const gridProps = {
    strokeDasharray: '3 6',
    stroke: 'var(--chart-grid)',
    vertical: false,
  }