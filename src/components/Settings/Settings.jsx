import { useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { useT } from '../../i18n'
import { PROVIDER_CONFIG } from '../../services/ai'

const MODEL_FIELD = { anthropic: 'anthropicModel', openai: 'openaiModel', gemini: 'geminiModel' }
import { KeyRound, Check, AlertTriangle, Sparkles, Trash2 } from 'lucide-react'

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

function StylePreferencesSection({ ts, settings, updateSettings }) {
  const [draft, setDraft] = useState(settings.stylePreferences || '')
  const [editing, setEditing] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const tsp = ts.stylePref
  const updatedAt = settings.stylePreferencesUpdatedAt
    ? new Date(settings.stylePreferencesUpdatedAt).toLocaleString()
    : null

  function handleSave() {
    updateSettings({
      stylePreferences:          draft.trim(),
      stylePreferencesUpdatedAt: new Date().toISOString(),
    })
    setEditing(false)
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 2000)
  }

  function handleClear() {
    if (!window.confirm(tsp.clearConfirm)) return
    updateSettings({ stylePreferences: '', stylePreferencesUpdatedAt: null })
    setDraft('')
    setEditing(false)
  }

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles size={16} className="text-brand-600" />
        <h2 className="font-semibold text-gray-800">{tsp.title}</h2>
      </div>
      <p className="text-xs text-gray-500 mb-4">{tsp.subtitle}</p>

      {!settings.stylePreferences && !editing ? (
        <p className="text-sm text-gray-400 italic">{tsp.empty}</p>
      ) : editing ? (
        <>
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            rows={8}
            placeholder={tsp.placeholder}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-400 resize-y leading-relaxed font-mono"
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-400">{draft.trim().split(/\s+/).filter(Boolean).length} {tsp.words}</span>
            <div className="flex gap-2">
              <button onClick={() => { setDraft(settings.stylePreferences || ''); setEditing(false) }} className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-800 transition-colors">
                {tsp.cancel}
              </button>
              <button onClick={handleSave} className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium rounded-lg transition-colors">
                {tsp.save}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50 border border-gray-100 rounded-lg p-3 max-h-64 overflow-y-auto scrollbar-thin">
            {settings.stylePreferences}
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400">
              {updatedAt ? `${tsp.updatedAt} ${updatedAt}` : ''}
              {savedFlash && <span className="text-green-500 ml-2"><Check size={11} className="inline mr-0.5" />{tsp.saved}</span>}
            </span>
            <div className="flex gap-2">
              <button onClick={handleClear} className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-500 hover:text-red-500 transition-colors">
                <Trash2 size={12} /> {tsp.clear}
              </button>
              <button onClick={() => setEditing(true)} className="px-3 py-1.5 text-xs text-brand-600 hover:bg-brand-50 rounded-lg transition-colors font-medium">
                {tsp.edit}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default function Settings() {
  const { settings, updateSettings } = useAppStore()
  const t = useT()
  const ts = t.settings

  const [keys, setKeys] = useState({
    apiKey:    settings.apiKey    || '',
    openaiKey: settings.openaiKey || '',
    geminiKey: settings.geminiKey || '',
  })
  const [savedKey, setSavedKey] = useState(null)

  function handleSaveKey(provider) {
    const field = KEY_FIELD[provider]
    updateSettings({ [field]: keys[field].trim() })
    setSavedKey(provider)
    setTimeout(() => setSavedKey(null), 2000)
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

      {/* Style preferences (learned from edits) */}
      <StylePreferencesSection ts={ts} settings={settings} updateSettings={updateSettings} />
    </div>
  )
}
