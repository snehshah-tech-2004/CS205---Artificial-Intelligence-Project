import { useLanguage } from '../i18n/LanguageContext'
import { useMoodDrivers } from '../utils/drivers'
import { CardHeader, EmptyState } from './Ui'

const fmt = (delta) => `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`

function MoodDrivers() {
  const { t } = useLanguage()
  const drivers = useMoodDrivers()
  const rows = drivers.slice(0, 8)
  const max = Math.max(0.5, ...rows.map((row) => Math.abs(row.delta)))
  const best = drivers.find((driver) => driver.delta >= 0.2)
  const worst = drivers.find((driver) => driver.delta <= -0.2)

  return (
    <div className="card">
      <CardHeader emoji="🔍" title={t('drivers.title')} subtitle={t('drivers.subtitle')} />

      {rows.length === 0 ? (
        <EmptyState emoji="🧩" text={t('drivers.empty')} />
      ) : (
        <>
          {(best || worst) && (
            <div className="mb-5 space-y-2">
              {best && (
                <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {best.emoji} {t('drivers.best', { label: t(best.labelKey), delta: fmt(best.delta) })}
                </p>
              )}
              {worst && (
                <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                  {worst.emoji} {t('drivers.worst', { label: t(worst.labelKey), delta: fmt(worst.delta) })}
                </p>
              )}
            </div>
          )}

          <ul className="space-y-4">
            {rows.map((row) => {
              const positive = row.delta >= 0
              return (
                <li key={row.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      <span aria-hidden="true">{row.emoji}</span>
                      <span className="truncate">{t(row.labelKey)}</span>
                    </span>
                    <span
                      className={`shrink-0 text-sm font-extrabold ${
                        positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {fmt(row.delta)}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-gray-100 dark:bg-white/10">
                    <span className="absolute left-1/2 top-0 h-full w-px bg-gray-300 dark:bg-white/25" />
                    <span
                      className={`absolute top-0 h-full rounded-full ${
                        positive ? 'left-1/2 bg-emerald-500' : 'right-1/2 bg-rose-500'
                      }`}
                      style={{ width: `${(Math.abs(row.delta) / max) * 50}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                    {t('drivers.counts', { withN: row.withN, withoutN: row.withoutN })}
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="mt-5 text-xs text-gray-500 dark:text-gray-400">{t('drivers.note')}</p>
        </>
      )}
    </div>
  )
}

export default MoodDrivers