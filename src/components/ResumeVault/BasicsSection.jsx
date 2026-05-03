import { useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { Check } from 'lucide-react'

const FIELD_KEYS = ['name', 'email', 'phone', 'location', 'linkedin', 'github', 'website']

export default function BasicsSection() {
  const { basics, setBasics, summary, setSummary } = useResumeStore()
  const [form, setForm]         = useState({ ...basics })
  const [summaryVal, setSummaryVal] = useState(summary || '')
  const [saved, setSaved]       = useState(false)
  const t  = useT()
  const tb = t.basics

  function handleSave() {
    setBasics(form)
    setSummary(summaryVal)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        {FIELD_KEYS.map(key => (
          <div key={key}>
            <label className="block text-xs font-medium text-gray-600 mb-1">{tb.fields[key]}</label>
            <input
              type="text"
              value={form[key] || ''}
              onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
              placeholder={tb.placeholders[key]}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">{tb.summaryLabel}</label>
        <textarea
          value={summaryVal}
          onChange={e => setSummaryVal(e.target.value)}
          placeholder={tb.summaryPH}
          rows={5}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
        />
      </div>

      <button
        onClick={handleSave}
        className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors"
      >
        {saved ? <><Check size={14} /> {tb.saved}</> : tb.save}
      </button>
    </div>
  )
}
