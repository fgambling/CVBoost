import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { runPipeline, PROVIDER_CONFIG, updateStylePreferences } from '../../services/ai'
import PipelineProgress from './PipelineProgress'
import ResumeOutput from '../Output/ResumeOutput'
import { useT } from '../../i18n'
import { Wand2, AlertTriangle, CheckCircle2, Check } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

export default function Generator() {
  const navigate = useNavigate()
  const { settings, addApplication, updateApplication } = useAppStore()
  const { generatorDraft, setGeneratorDraft } = useAppStore()
  const resumeStore = useResumeStore()
  const t = useT()
  const tg = t.generator

  // Initialise from in-memory draft so navigation doesn't wipe state
  const [form, setFormState]     = useState(generatorDraft.form)
  const [result, setResultState] = useState(generatorDraft.result)
  const [lastAppId, setLastAppIdState] = useState(generatorDraft.lastAppId)
  const [markedApplied, setMarkedAppliedState] = useState(generatorDraft.markedApplied)

  // Wrap setters to keep draft in sync
  function setForm(val)         { const v = typeof val === 'function' ? val(form)     : val; setFormState(v);         setGeneratorDraft({ form: v }) }
  function setResult(val)       { const v = typeof val === 'function' ? val(result)   : val; setResultState(v);       setGeneratorDraft({ result: v }) }
  function setLastAppId(val)    { setLastAppIdState(val);    setGeneratorDraft({ lastAppId: val }) }
  function setMarkedApplied(val){ setMarkedAppliedState(val); setGeneratorDraft({ markedApplied: val }) }

  const [running, setRunning]       = useState(false)
  const [step, setStep]             = useState(0)
  const [stepMsg, setStepMsg]       = useState('')
  const [error, setError]           = useState('')
  const [hasEdits, setHasEdits]         = useState(false)
  const [confirmRegen, setConfirmRegen] = useState(false)
  const [failedStep, setFailedStep]     = useState(0)
  const [stepCache, setStepCache]       = useState({})

  const provider    = settings.provider || 'anthropic'
  const activeKey   = settings[KEY_FIELD[provider]] || ''
  const activeModel = settings[`${provider}Model`] || undefined
  const hasKey      = !!activeKey

  function onProgress(n, msg) { setStep(n); setStepMsg(msg) }

  function handleGenerate() {
    if (result && !confirmRegen) {
      setConfirmRegen(true)
      return
    }
    doGenerate()
  }

  async function doGenerate(retryFromStep = 1) {
    setConfirmRegen(false)
    if (!hasKey)  { setError(tg.noKey); return }
    if (!form.jd) { setError(tg.emptyJD); return }

    const vault = resumeStore.getSnapshot()
    const hasName    = !!(vault.basics?.name?.trim())
    const hasContent = vault.experiences.length > 0 || vault.projects.length > 0 || vault.skillGroups?.length > 0

    if (!hasName && !hasContent) { setError(tg.missingBoth);  return }
    if (!hasName)                { setError(tg.missingName);  return }
    if (!hasContent)             { setError(tg.emptyVault);   return }

    setError('')
    setFailedStep(0)
    setRunning(true)
    setResult(null)
    setHasEdits(false)
    setStep(retryFromStep)

    const cache = retryFromStep > 1 ? stepCache : {}
    try {
      const lang = settings.uiLanguage || 'en'
      const pipelineResult = await runPipeline({
        provider, apiKey: activeKey, model: activeModel,
        jd: form.jd, company: form.company, role: form.role,
        language: lang, vault, onProgress,
        startFrom: retryFromStep, cache,
        stylePreferences: settings.stylePreferences || '',
      })

      setStepCache({ jdAnalysis: pipelineResult.jdAnalysis, matchResult: pipelineResult.matchResult })

      const id = addApplication({
        company:                 form.company,
        role:                    form.role,
        jd:                      form.jd,
        generatedResume:         pipelineResult.generatedResume,
        coverLetter:             pipelineResult.coverLetter,
        originalGeneratedResume: pipelineResult.generatedResume,
        originalCoverLetter:     pipelineResult.coverLetter,
        gaps:                    pipelineResult.gaps,
        status:                  'drafting',
        language:                lang,
        learnedFromEdits:        false,
      })

      setLastAppId(id)
      setResult({
        resume:      pipelineResult.generatedResume,
        coverLetter: pipelineResult.coverLetter,
        gaps:        pipelineResult.gaps,
        keywords:    pipelineResult.jdAnalysis?.keywords || [],
      })
    } catch (err) {
      setFailedStep(step)
      setError(err.message || 'Something went wrong. Check your API key and try again.')
    } finally {
      setRunning(false)
    }
  }

  const learnFromApplication = useAppStore(s => s.learnFromApplication)

  function handleMarkApplied() {
    if (!lastAppId) return
    updateApplication(lastAppId, { status: 'applied' })
    setMarkedApplied(true)
    learnFromApplication(lastAppId, updateStylePreferences)
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{tg.title}</h1>
      <p className="text-gray-500 text-sm mb-6">{tg.subtitle}</p>

      {!hasKey && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-amber-700 text-sm">
          <AlertTriangle size={16} />
          {PROVIDER_CONFIG[provider]?.label} — {tg.noKey}{' '}
          <button className="underline font-medium" onClick={() => navigate('/settings')}>{tg.goSettings}</button>
        </div>
      )}

      {/* Top: form + pipeline side by side */}
      <div className="grid grid-cols-2 gap-6 mb-6">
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
              rows={14}
              disabled={running}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none disabled:opacity-50 scrollbar-thin"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <span>{error}</span>
                {failedStep > 1 && (
                  <button
                    onClick={() => doGenerate(failedStep)}
                    className="ml-3 underline text-red-700 font-medium hover:text-red-900"
                  >
                    {tg.retryStep} {failedStep}
                  </button>
                )}
              </div>
            </div>
          )}

          {confirmRegen && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-500" />
              <div className="flex-1">
                <p className="font-medium mb-1">{tg.regenWarning}</p>
                <div className="flex gap-2">
                  <button onClick={doGenerate} className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-xs font-medium transition-colors">
                    {tg.regenConfirm}
                  </button>
                  <button onClick={() => setConfirmRegen(false)} className="px-3 py-1 border border-amber-300 text-amber-700 rounded-md text-xs font-medium hover:bg-amber-100 transition-colors">
                    {tg.regenCancel}
                  </button>
                </div>
              </div>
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

        {/* Right: pipeline / status */}
        <div className="space-y-4">
          {(running || step > 0) && !result && (
            <PipelineProgress currentStep={step} message={stepMsg} />
          )}

          {result && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
              <CheckCircle2 size={16} className="text-green-500 shrink-0" />
              <span className="text-sm text-green-700 font-medium">{tg.done}</span>
            </div>
          )}

          {!running && step === 0 && !result && (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-6 text-center">
              <Wand2 className="text-gray-300 mx-auto mb-3" size={32} />
              <p className="text-sm text-gray-400">{tg.placeholder}</p>
            </div>
          )}
        </div>
      </div>

      {/* Output — full width, shown after generation */}
      {result && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <ResumeOutput
            resume={result.resume}
            coverLetter={result.coverLetter}
            gaps={result.gaps}
            candidateName={resumeStore.basics?.name}
            keywords={result.keywords}
            headerAction={
              <button
                onClick={handleMarkApplied}
                disabled={markedApplied}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  markedApplied
                    ? 'bg-green-50 border-green-300 text-green-700 cursor-default'
                    : 'bg-white border-gray-300 text-gray-500 hover:border-brand-400 hover:text-brand-700'
                }`}
              >
                {markedApplied ? <><Check size={12} /> {tg.applied}</> : tg.markApplied}
              </button>
            }
            onUpdateResume={val => {
              setResult(r => ({ ...r, resume: val }))
              setHasEdits(true)
              if (lastAppId) updateApplication(lastAppId, { generatedResume: val })
            }}
            onUpdateCoverLetter={val => {
              setResult(r => ({ ...r, coverLetter: val }))
              setHasEdits(true)
              if (lastAppId) updateApplication(lastAppId, { coverLetter: val })
            }}
          />
        </div>
      )}
    </div>
  )
}
