import { useLanguage } from '../i18n/LanguageContext'
import { MOOD_EMOJI } from '../utils/moods'
import { TAGS } from '../utils/tags'
import { EXERCISE_TYPES, MEAL_TYPES, calcSleepHours, countDraft } from '../utils/captureDraft'

function Section({ emoji, title, on, onToggle, children }) {
  return (
    <section
      className={`rounded-2xl border p-3 ${
        on
          ? 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/30 dark:bg-indigo-950/30'
          : 'border-black/5 bg-gray-50 opacity-70 dark:border-white/10 dark:bg-white/5'
      }`}
    >
      <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm font-bold text-gray-900 dark:text-white">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => onToggle(e.target.checked)}
          className="h-5 w-5 rounded accent-indigo-600"
        />
        <span aria-hidden="true">{emoji}</span>
        {title}
      </label>
      {on && <div className="mt-2 space-y-2">{children}</div>}
    </section>
  )
}

function CaptureReview({ draft, setDraft, onSave, onBack }) {
  const { t } = useLanguage()
  const count = countDraft(draft)

  const patch = (key, changes) => setDraft((d) => ({ ...d, [key]: { ...d[key], ...changes } }))
  const patchList = (key, index, changes) =>
    setDraft((d) => ({ ...d, [key]: d[key].map((item, i) => (i === index ? { ...item, ...changes } : item)) }))

  return (
    <div className="space-y-3 p-4">
      <div>
        <h3 className="text-base font-extrabold text-gray-900 dark:text-white">✨ {t('cap.reviewTitle')}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">{t('cap.reviewHint')}</p>
      </div>

      {draft.mood && (
        <Section emoji="🙂" title={t('cap.mood')} on={draft.mood.on} onToggle={(on) => patch('mood', { on })}>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => patch('mood', { value: mood })}
                aria-pressed={draft.mood.value === mood}
                aria-label={t(`mood.label.${mood}`)}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 text-2xl ${
                  draft.mood.value === mood
                    ? 'border-indigo-500 bg-white dark:bg-indigo-950/60'
                    : 'border-transparent bg-white/60 dark:bg-white/5'
                }`}
              >
                <span aria-hidden="true">{MOOD_EMOJI[mood]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((tag) => {
              const active = draft.mood.tags.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    patch('mood', { tags: active ? draft.mood.tags.filter((id) => id !== tag.id) : [...draft.mood.tags, tag.id] })
                  }
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 text-xs font-semibold ${
                    active
                      ? 'border-indigo-500 bg-white text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                      : 'border-gray-200 bg-white/60 text-gray-600 dark:border-white/10 dark:bg-white/5 dark:text-gray-300'
                  }`}
                >
                  <span aria-hidden="true">{tag.emoji}</span>
                  {t(`tag.${tag.id}`)}
                </button>
              )
            })}
          </div>
          <label className="block">
            <span className="field-label">{t('cap.note')}</span>
            <input
              type="text"
              maxLength={300}
              value={draft.mood.note}
              onChange={(e) => patch('mood', { note: e.target.value })}
              className="field"
            />
          </label>
        </Section>
      )}

      {draft.sleep && (
        <Section emoji="😴" title={t('cap.sleep')} on={draft.sleep.on} onToggle={(on) => patch('sleep', { on })}>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="field-label">{t('cap.bedtime')}</span>
              <input type="time" value={draft.sleep.bedtime} onChange={(e) => patch('sleep', { bedtime: e.target.value })} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('cap.wake')}</span>
              <input type="time" value={draft.sleep.wake} onChange={(e) => patch('sleep', { wake: e.target.value })} className="field" />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <label className="block flex-1">
              <span className="field-label">{t('cap.quality')}</span>
              <select value={draft.sleep.quality} onChange={(e) => patch('sleep', { quality: Number(e.target.value) })} className="field">
                {[1, 2, 3, 4, 5].map((q) => (
                  <option key={q} value={q}>{q} – {t(`sleep.q.${q}`)}</option>
                ))}
              </select>
            </label>
            <p className="pt-5 text-sm font-bold text-indigo-700 dark:text-indigo-300">
              {calcSleepHours(draft.sleep.bedtime, draft.sleep.wake).toFixed(1)} {t('unit.h')}
            </p>
          </div>
        </Section>
      )}

      {draft.water && (
        <Section emoji="💧" title={t('cap.water')} on={draft.water.on} onToggle={(on) => patch('water', { on })}>
          <input
            type="number"
            min="50"
            max="5000"
            value={draft.water.ml}
            onChange={(e) => patch('water', { ml: e.target.value })}
            aria-label={t('cap.water')}
            className="field"
          />
        </Section>
      )}

      {draft.exercise.map((item, index) => (
        <Section
          key={`ex-${index}`}
          emoji="🏃"
          title={t('cap.exercise')}
          on={item.on}
          onToggle={(on) => patchList('exercise', index, { on })}
        >
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-3 block sm:col-span-1">
              <select
                value={item.type}
                onChange={(e) => patchList('exercise', index, { type: e.target.value })}
                aria-label={t('exercise.type')}
                className="field"
              >
                {EXERCISE_TYPES.map((type) => (
                  <option key={type} value={type}>{t(`exercise.type.${type}`)}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">{t('cap.minutes')}</span>
              <input type="number" min="1" max="600" value={item.duration} onChange={(e) => patchList('exercise', index, { duration: e.target.value })} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('cap.kcal')}</span>
              <input type="number" min="0" max="5000" value={item.calories} onChange={(e) => patchList('exercise', index, { calories: e.target.value })} className="field" />
            </label>
          </div>
        </Section>
      ))}

      {draft.meals.map((item, index) => (
        <Section
          key={`meal-${index}`}
          emoji="🍽️"
          title={t('cap.meals')}
          on={item.on}
          onToggle={(on) => patchList('meals', index, { on })}
        >
          <div className="grid grid-cols-2 gap-2">
            <select
              value={item.mealType}
              onChange={(e) => patchList('meals', index, { mealType: e.target.value })}
              aria-label={t('meal.meal')}
              className="field"
            >
              {MEAL_TYPES.map((type) => (
                <option key={type} value={type}>{t(`meal.type.${type}`)}</option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              max="5000"
              value={item.calories}
              onChange={(e) => patchList('meals', index, { calories: e.target.value })}
              aria-label={t('cap.kcal')}
              className="field"
            />
            <input
              type="text"
              maxLength={60}
              value={item.name}
              onChange={(e) => patchList('meals', index, { name: e.target.value })}
              aria-label={t('meal.nameLabel')}
              className="field col-span-2"
            />
          </div>
          {item.estimated && <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{t('cap.estimated')}</p>}
        </Section>
      ))}

      <p className="text-xs text-gray-500 dark:text-gray-400">{t('cap.privacy')}</p>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSave} disabled={count === 0} className="btn-primary flex-1">
          {t('cap.saveAll', { n: count })}
        </button>
        <button type="button" onClick={onBack} className="btn-ghost">
          {t('cap.back')}
        </button>
      </div>
    </div>
  )
}

export default CaptureReview