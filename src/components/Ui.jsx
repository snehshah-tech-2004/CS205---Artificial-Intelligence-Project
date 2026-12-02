import { useLanguage } from '../i18n/LanguageContext'
import { Icon } from './Icons'

export function CardHeader({ emoji, title, subtitle }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl dark:bg-indigo-950/60"
      >
        {emoji}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold leading-tight text-gray-900 dark:text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
      </div>
    </div>
  )
}

export function EmptyState({ emoji, text }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 py-6 text-center">
      <span aria-hidden="true" className="text-3xl">{emoji}</span>
      <p className="max-w-xs text-sm text-gray-500 dark:text-gray-400">{text}</p>
    </div>
  )
}

export function EntryRow({ icon, title, meta, actions, children }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm dark:bg-gray-800"
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</p>
          {meta && <p className="text-xs text-gray-500 dark:text-gray-400">{meta}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {children}
    </div>
  )
}

export function DeleteButton({ onClick }) {
  const { t } = useLanguage()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('common.delete')}
      title={t('common.delete')}
      className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
    >
      <Icon name="trash" className="h-4 w-4" />
    </button>
  )
}

export function ShowMore({ total, limit, expanded, onToggle }) {
  const { t } = useLanguage()
  if (total <= limit) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
    >
      {expanded ? t('common.showLess') : t('common.showAll', { n: total })}
    </button>
  )
}

export function ErrorText({ children }) {
  return (
    <p role="alert" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
      {children}
    </p>
  )
}