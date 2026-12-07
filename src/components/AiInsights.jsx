import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { buildSummary } from '../utils/healthSummary'
import { aiErrorKeys, callApi } from '../utils/api'
import { CardHeader } from './Ui'

const ERRORS = {
  signin: 'insights.errSignin',
  limit: 'insights.errLimit',
  generic: 'insights.errGeneric',
}

function AiInsights() {
  const { t, language } = useLanguage()
  const health = useHealthData()
  const [status, setStatus] = useState('idle')
  const [text, setText] = useState('')
  const [errorKey, setErrorKey] = useState('')

  const generate = async () => {
    const summary = buildSummary(health)
    if (!summary) {
      setErrorKey('insights.errNoData')
      setStatus('error')
      return
    }

    setStatus('loading')
    setErrorKey('')
    try {
      const data = await callApi('/api/insights', { summary, language })
      setText(data.text)
      setStatus('done')
    } catch (err) {
      setErrorKey(aiErrorKeys[err.kind] || ERRORS[err.kind] || 'insights.errGeneric')
      setStatus('error')
    }
  }

  return (
    <div className="card">
      <CardHeader emoji="✨" title={t('insights.title')} subtitle={t('insights.intro')} />

      <button type="button" onClick={generate} disabled={status === 'loading'} className="btn-primary">
        {status === 'done' ? t('insights.refresh') : t('insights.generate')}
      </button>

      {status === 'loading' && (
        <p aria-live="polite" className="mt-4 text-sm text-gray-600 dark:text-gray-300">
          {t('insights.loading')}
        </p>
      )}

      {status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-amber-700 dark:text-amber-300">
          {t(errorKey)}
        </p>
      )}

      {status === 'done' && (
        <div className="mt-4 rounded-lg bg-indigo-50 p-4 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100">
          <p className="whitespace-pre-wrap break-words text-sm">{text}</p>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t('insights.disclaimer')}</p>
        </div>
      )}
    </div>
  )
}

export default AiInsights