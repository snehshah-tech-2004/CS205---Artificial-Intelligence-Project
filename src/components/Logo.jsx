const PETALS = [
    { x: 24, y: 14, color: '#ef4444' },
    { x: 33.51, y: 20.91, color: '#f97316' },
    { x: 29.88, y: 32.09, color: '#eab308' },
    { x: 18.12, y: 32.09, color: '#84cc16' },
    { x: 14.49, y: 20.91, color: '#22c55e' },
  ]
  
  function Logo({ className = 'h-10 w-10' }) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-black/5 dark:bg-gray-100 ${className}`}
      >
        <svg viewBox="0 0 48 48" className="h-[88%] w-[88%]">
          {PETALS.map((petal) => (
            <circle key={petal.color} cx={petal.x} cy={petal.y} r="8" fill={petal.color} opacity="0.92" />
          ))}
          <circle cx="24" cy="24" r="5.6" fill="#ffffff" />
          <circle cx="24" cy="24" r="2.6" style={{ fill: 'rgb(var(--accent-600))' }} />
        </svg>
      </span>
    )
  }
  
  export default Logo