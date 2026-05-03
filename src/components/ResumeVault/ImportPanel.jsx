import { useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { parseFullResume } from '../../services/ai'
import { useT } from '../../i18n'
import { Upload, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

export default function ImportPanel({ onClose }) {
  const { settings } = useAppStore()
  const { bulkImport } = useResumeStore()
  const t = useT()
  const ti = t.vault.import

  const [text, setText]     = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errMsg, setErrMsg] = useState('')

  async function handleImport() {
    if (!text.trim()) return
    const { provider } = settings
    const apiKey = settings[KEY_FIELD[provider]]
    const model  = settings[`${provider}Model`]
    if (!apiKey) { setErrMsg(ti.noKey); setStatus('error'); return }

    setStatus('loading')
    setErrMsg('')
    try {
      const parsed = await parseFullResume(provider, apiKey, model, text.trim())
      bulkImport(parsed)
      setStatus('done')
    } catch (e) {
      setErrMsg(e.message || 'Parse failed')
      setStatus('error')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">{ti.title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <p className="text-sm text-gray-500">{ti.hint}</p>

        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={ti.placeholder}
          className="w-full h-64 border border-gray-200 rounded-xl p-4 text-sm text-gray-800 leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-brand-400"
        />

        {status === 'error' && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            <AlertTriangle size={14} /> {errMsg}
          </div>
        )}

        {status === 'done' && (
          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            <CheckCircle2 size={14} /> {ti.success}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-800 transition-colors">
            {status === 'done' ? ti.close : ti.cancel}
          </button>
          {status !== 'done' && (
            <button
              onClick={handleImport}
              disabled={!text.trim() || status === 'loading'}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {status === 'loading'
                ? <><Loader2 size={14} className="animate-spin" /> {ti.parsing}</>
                : <><Upload size={14} /> {ti.import}</>
              }
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
