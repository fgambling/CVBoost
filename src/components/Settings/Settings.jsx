import { useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { PROVIDER_CONFIG } from '../../services/ai'

const MODEL_FIELD = { anthropic: 'anthropicModel', openai: 'openaiModel', gemini: 'geminiModel' }
import { KeyRound, Download, Upload, Check, AlertTriangle } from 'lucide-react'

const PROVIDERS = ['anthropic', 'openai', 'gemini']

const KEY_FIELD = {
  anthropic: 'apiKey',
  openai:    'openaiKey',
  gemini:    'geminiKey',
}

function ApiKeyInput({ providerKey, meta, value, onChange, onSave, saved, hasKey }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <input
          type="password"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={meta.placeholder}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <button
          onClick={onSave}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 shrink-0"
        >
          {saved ? <><Check size={14} /> Saved</> : 'Save'}
        </button>
      </div>
      {hasKey ? (
        <div className="flex items-center gap-1.5 text-green-600 text-xs">
          <Check size={12} /> Key configured
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-amber-600 text-xs">
          <AlertTriangle size={12} /> No key set
        </div>
      )}
    </div>
  )
}

export default function Settings() {
  const { settings, updateSettings, exportAll, importAll } = useAppStore()
  const resumeStore = useResumeStore()
  const t = useT()
  const ts = t.settings

  const [keys, setKeys] = useState({
    apiKey:    settings.apiKey    || '',
    openaiKey: settings.openaiKey || '',
    geminiKey: settings.geminiKey || '',
  })
  const [savedKey, setSavedKey]   = useState(null)
  const [importError, setImportError] = useState('')

  function handleSaveKey(provider) {
    const field = KEY_FIELD[provider]
    updateSettings({ [field]: keys[field].trim() })
    setSavedKey(provider)
    setTimeout(() => setSavedKey(null), 2000)
  }

  function handleExportResume() {
    const snapshot = resumeStore.getSnapshot()
    const now = new Date().toISOString()
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cvboost-resume-vault-${now.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    updateSettings({ lastExportedAt: now })
  }

  function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = evt => {
      try {
        importAll(JSON.parse(evt.target.result))
        setImportError('')
        alert('Import successful!')
      } catch {
        setImportError(ts.importError)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const activeProvider = settings.provider || 'anthropic'

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">{ts.title}</h1>
        <p className="text-gray-500 text-sm">{ts.subtitle}</p>
      </div>

      {/* AI Provider */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound size={18} className="text-brand-600" />
          <h2 className="font-semibold text-gray-800">{ts.providerTitle}</h2>
        </div>

        {/* Provider tabs */}
        <div className="flex gap-1.5 mb-5 p-1 bg-gray-100 rounded-lg w-fit">
          {PROVIDERS.map(p => (
            <button
              key={p}
              onClick={() => updateSettings({ provider: p })}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeProvider === p
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {ts.providers[p]}
            </button>
          ))}
        </div>

        {/* Key input + model selector for active provider */}
        {PROVIDERS.map(p => {
          if (p !== activeProvider) return null
          const meta        = ts.providerKeys[p]
          const keyField    = KEY_FIELD[p]
          const modelField  = MODEL_FIELD[p]
          const cfg         = PROVIDER_CONFIG[p]
          const activeModel = settings[modelField] || cfg.defaultModel
          return (
            <div key={p} className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-3">
                  {ts.keyDesc}{' '}
                  <a href={meta.href} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">
                    {meta.link}
                  </a>
                </p>
                <ApiKeyInput
                  meta={meta}
                  value={keys[keyField]}
                  onChange={val => setKeys(k => ({ ...k, [keyField]: val }))}
                  onSave={() => handleSaveKey(p)}
                  saved={savedKey === p}
                  hasKey={!!settings[keyField]}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">Model</label>
                <div className="flex flex-wrap gap-2">
                  {cfg.models.map(m => (
                    <button
                      key={m.id}
                      onClick={() => updateSettings({ [modelField]: m.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        activeModel === m.id
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-brand-400'
                      }`}
                    >
                      {settings.uiLanguage === 'zh' ? m.labelZh : m.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )
        })}

        {/* Summary of all configured keys */}
        <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
          {PROVIDERS.map(p => {
            const field = KEY_FIELD[p]
            const configured = !!settings[field]
            return (
              <span
                key={p}
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  configured ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
                }`}
              >
                {configured ? '✓ ' : ''}{ts.providers[p]}
              </span>
            )
          })}
        </div>
      </section>

      {/* UI Language */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-800 mb-4">{ts.uiLangTitle}</h2>
        <div className="flex gap-3">
          {[{ value: 'en', label: 'English' }, { value: 'zh', label: '中文' }].map(opt => (
            <button
              key={opt.value}
              onClick={() => updateSettings({ uiLanguage: opt.value })}
              className={`px-5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                settings.uiLanguage === opt.value
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-brand-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-800 mb-4">{ts.dataTitle}</h2>

        {/* Backup reminder */}
        {(() => {
          const last = settings.lastExportedAt
          if (!last) {
            return (
              <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
                <AlertTriangle size={14} className="shrink-0" />
                {ts.backupNever}
              </div>
            )
          }
          const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000)
          if (days >= 7) {
            return (
              <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
                <AlertTriangle size={14} className="shrink-0" />
                {ts.backupOld?.replace('{days}', days)}
              </div>
            )
          }
          return (
            <p className="text-xs text-gray-400 mb-4">
              {ts.backupOk?.replace('{date}', new Date(last).toLocaleDateString())}
            </p>
          )
        })()}

        <div className="flex flex-wrap gap-3">
          <button onClick={exportAll} className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
            <Download size={15} /> {ts.exportApps}
          </button>
          <button onClick={handleExportResume} className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
            <Download size={15} /> {ts.exportResume}
          </button>
          <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer">
            <Upload size={15} /> {ts.importApps}
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
        </div>
        {importError && <p className="mt-2 text-red-500 text-xs">{importError}</p>}
      </section>
    </div>
  )
}
