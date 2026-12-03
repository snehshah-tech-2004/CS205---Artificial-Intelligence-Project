import { useLanguage } from '../i18n/LanguageContext'
import { TAG_EMOJI } from '../utils/tags'

function TagChips({ tags }) {
  const { t } = useLanguage()
  const list = Array.isArray(tags) ? tags.filter((id) => TAG_EMOJI[id]) : []
  if (list.length === 0) return null

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {list.map((id) => (
        <span
          key={id}
          className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
        >
          <span aria-hidden="true">{TAG_EMOJI[id]}</span>
          {t(`tag.${id}`)}
        </span>
      ))}
    </div>
  )
}

export default TagChips