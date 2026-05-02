import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { runPipeline, PROVIDER_CONFIG } from '../../services/ai'
import PipelineProgress from './PipelineProgress'
import { useT } from '../../i18n'
import { Wand2, AlertTriangle, CheckCircle2 } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

export default function Generator() {
  const navigate = useNavigate()
  const { settings, addApplication } = useAppStore()
  const resumeStore = useResumeStore()
  const t = useT()
  const tg = t.generator

  const [form, setForm] = useState({
    company: '',
    role:    '',
    jd:      '',
  })
  const [running, setRunning]       = useState(false)
  const [step, setStep]             = useState(0)
  const [stepMsg, setStepMsg]       = useState('')
  const [error, setError]           = useState('')
  const [done, setDone]             = useState(false)
  const [lastAppId, setLastAppId]   = useState(null)

  const provider    = settings.provider || 'anthropic'
  const activeKey   = settings[KEY_FIELD[provider]] || ''
  const activeModel = settings[`${provider}Model`] || undefined
  const hasKey      = !!activeKey

  function onProgress(n, msg) {
    setStep(n)
    setStepMsg(msg)
  }

  async function handleGenerate() {
    if (!hasKey)  { setError(tg.noKey); return }
    if (!form.jd) { setError(tg.emptyJD); return }

    const vault = resumeStore.getSnapshot()
    const hasContent =
      vault.experiences.length > 0 ||
      vault.projects.length > 0 ||
      vault.skills.length > 0

    if (!hasContent) { setError(tg.emptyVault); return }

    setError('')
    setRunning(true)
    setDone(false)
    setStep(1)

    try {
      const lang = settings.uiLanguage || 'en'
      const result = await runPipeline({
        provider,
        apiKey:   activeKey,
        model:    activeModel,
        jd:       form.jd,
        company:  form.company,
        role:     form.role,
        language: lang,
        vault,
        onProgress,
      })

      const id = addApplication({
        company:         form.company,
        role:            form.role,
        jd:              form.jd,
        generatedResume: result.generatedResume,
        coverLetter:     result.coverLetter,
        gaps:            result.gaps,
        status:          'drafting',
        language:        lang,
      })

      setLastAppId(id)
      setDone(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Check your API key and try again.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{tg.title}</h1>
      <p className="text-gray-500 text-sm mb-8">{tg.subtitle}</p>

      {!hasKey && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-amber-700 text-sm">
          <AlertTriangle size={16} />
          {PROVIDER_CONFIG[provider]?.label} — {tg.noKey}{' '}
          <button className="underline font-medium" onClick={() => navigate('/settings')}>{tg.goSettings}</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Form */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{tg.company}</label>
              <input
                type="text"
                value={form.company}
                onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                placeholder={tg.companyPH}
                disabled={running}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{tg.role}</label>
              <input
                type="text"
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                placeholder={tg.rolePH}
                disabled={running}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{tg.jd}</label>
            <textarea
              value={form.jd}
              onChange={e => setForm(f => ({ ...f, jd: e.target.value }))}
              placeholder={tg.jdPH}
              rows={16}
              disabled={running}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none disabled:opacity-50 scrollbar-thin"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={running || !hasKey}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm transition-colors"
          >
            <Wand2 size={16} />
            {running ? tg.generating : tg.generate}
          </button>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {(running || step > 0) && (
            <PipelineProgress currentStep={step} message={stepMsg} />
          )}

          {done && lastAppId && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center">
              <CheckCircle2 className="text-green-500 mx-auto mb-3" size={32} />
              <div className="font-semibold text-green-800 mb-1">{tg.done}</div>
              <p className="text-sm text-green-700 mb-4">{tg.doneSub}</p>
              <button
                onClick={() => navigate(`/applications/${lastAppId}`)}
                className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                {tg.viewResult}
              </button>
            </div>
          )}

          {!running && step === 0 && (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-6 text-center">
              <Wand2 className="text-gray-300 mx-auto mb-3" size={32} />
              <p className="text-sm text-gray-400">{tg.placeholder}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
