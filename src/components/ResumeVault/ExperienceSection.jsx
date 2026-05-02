import { useRef, useState } from 'react'
import { useResumeStore, descriptionToBullets } from '../../store/resumeStore'
import { useAppStore } from '../../store/appStore'
import { useT } from '../../i18n'
import { BULLET_TYPES } from '../../types'
import { parseExperienceText } from '../../services/ai'
import { Plus, Trash2, ChevronDown, ChevronUp, Check, Sparkles, Loader2, X } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function TechTags({ tech, onAdd, onRemove, placeholder }) {
  const [input, setInput] = useState('')
  function handleAdd() {
    const t = input.trim()
    if (!t) return
    onAdd(t)
    setInput('')
  }
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {(tech || []).map((t, i) => (
          <span key={i} className="flex items-center gap-1 text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">
            {t}
            <button onClick={() => onRemove(i)}><X size={10} /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder={placeholder}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <button onClick={handleAdd} className="text-xs text-brand-600 font-medium px-2">+</button>
      </div>
    </div>
  )
}

function BulletRow({ bullet, onChange, onDelete, onEnter, onBackspace, inputRef, bulletTypeLabels }) {
  const typeMeta = BULLET_TYPES.find(t => t.id === bullet.type) || BULLET_TYPES[0]

  function handleKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); onEnter() }
    if (e.key === 'Backspace' && bullet.text === '') { e.preventDefault(); onBackspace() }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-300 text-sm select-none shrink-0">—</span>
      <input
        ref={inputRef}
        type="text"
        value={bullet.text}
        onChange={e => onChange({ ...bullet, text: e.target.value })}
        onKeyDown={handleKeyDown}
        className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 min-w-0"
      />
      <select
        value={bullet.type}
        onChange={e => onChange({ ...bullet, type: e.target.value })}
        className={`shrink-0 text-xs font-medium px-2 py-1.5 rounded-lg border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-400 ${typeMeta.color}`}
      >
        {BULLET_TYPES.map(t => (
          <option key={t.id} value={t.id}>{bulletTypeLabels[t.id]}</option>
        ))}
      </select>
      <button onClick={onDelete} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
        <X size={13} />
      </button>
    </div>
  )
}

function BulletEditor({ bullets, onChange, te }) {
  const refs = useRef([])

  function update(i, updated) {
    const next = [...bullets]
    next[i] = updated
    onChange(next)
  }

  function addBullet(afterIndex) {
    const next = [...bullets]
    const newBullet = { id: uid(), text: '', type: 'general' }
    next.splice(afterIndex + 1, 0, newBullet)
    onChange(next)
    setTimeout(() => refs.current[afterIndex + 1]?.focus(), 0)
  }

  function removeBullet(i) {
    if (bullets.length === 1) { onChange([{ id: uid(), text: '', type: 'general' }]); return }
    const next = bullets.filter((_, idx) => idx !== i)
    onChange(next)
    setTimeout(() => refs.current[Math.max(0, i - 1)]?.focus(), 0)
  }

  return (
    <div className="space-y-1.5">
      {bullets.map((b, i) => (
        <BulletRow
          key={b.id}
          bullet={b}
          inputRef={el => refs.current[i] = el}
          onChange={updated => update(i, updated)}
          onEnter={() => addBullet(i)}
          onBackspace={() => removeBullet(i)}
          onDelete={() => removeBullet(i)}
          bulletTypeLabels={te.bulletTypes}
        />
      ))}
      <button
        onClick={() => addBullet(bullets.length - 1)}
        className="text-xs text-brand-600 hover:text-brand-800 font-medium pl-5"
      >
        {te.addBullet}
      </button>
    </div>
  )
}

function PastePanel({ te, onParsed }) {
  const { settings } = useAppStore()
  const [text, setText]       = useState('')
  const [parsing, setParsing] = useState(false)
  const [error, setError]     = useState('')

  async function handleParse() {
    if (!text.trim()) return
    const provider = settings.provider || 'anthropic'
    const apiKey   = settings[KEY_FIELD[provider]] || ''
    const model    = settings[`${provider}Model`] || undefined
    setParsing(true)
    setError('')
    try {
      const result = await parseExperienceText(provider, apiKey, model, text)
      onParsed(result)
      setText('')
    } catch {
      setError(te.parseError)
    } finally {
      setParsing(false)
    }
  }

  return (
    <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 space-y-2">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={te.pastePH}
        rows={5}
        className="w-full text-sm border border-brand-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
      />
      <div className="flex items-center gap-3">
        <button
          onClick={handleParse}
          disabled={parsing || !text.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors"
        >
          {parsing
            ? <><Loader2 size={12} className="animate-spin" /> {te.parsing}</>
            : <><Sparkles size={12} /> {te.parse}</>}
        </button>
        {error && <span className="text-xs text-red-500">{error}</span>}
      </div>
    </div>
  )
}

function ExperienceCard({ exp, onUpdate, onDelete, te }) {
  // Migrate old description → bullets on first open
  function initBullets() {
    if (exp.bullets && exp.bullets.length > 0) return exp.bullets
    if (exp.description) return descriptionToBullets(exp.description)
    return [{ id: uid(), text: '', type: 'general' }]
  }

  const [open, setOpen]           = useState(false)
  const [form, setForm]           = useState({ ...exp })
  const [bullets, setBullets]     = useState([])
  const [saved, setSaved]         = useState(false)
  const [showPaste, setShowPaste] = useState(false)

  function handleOpen() {
    if (open) {
      onUpdate({ ...form, bullets, description: undefined })
    } else {
      setForm({ ...exp })
      setBullets(initBullets())
    }
    setOpen(o => !o)
  }

  function handleConfirm() {
    onUpdate({ ...form, bullets, description: undefined })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleParsed(parsed) {
    const { bullets: parsedBullets, description, tech, ...rest } = parsed
    setForm(f => ({ ...f, ...rest, tech: tech || f.tech }))
    if (parsedBullets && parsedBullets.length > 0) {
      setBullets(parsedBullets)
    } else if (description) {
      setBullets(descriptionToBullets(description))
    }
    setShowPaste(false)
  }

  function addTech(t) { setForm(f => ({ ...f, tech: [...(f.tech || []), t] })) }
  function removeTech(i) {
    setForm(f => { const tech = [...(f.tech || [])]; tech.splice(i, 1); return { ...f, tech } })
  }

  const displayTitle = exp.company || exp.title
    ? `${exp.title || te.newTitle} @ ${exp.company || '—'}`
    : te.newTitle

  const bulletCount = (exp.bullets?.length) || (exp.description ? exp.description.split('\n').filter(Boolean).length : 0)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={handleOpen}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="text-sm font-medium text-gray-800">{displayTitle}</span>
        <div className="flex items-center gap-2">
          {(exp.tech || []).slice(0, 3).map(t => (
            <span key={t} className="text-xs bg-brand-100 text-brand-700 px-1.5 py-0.5 rounded">{t}</span>
          ))}
          {bulletCount > 0 && (
            <span className="text-xs text-gray-400">{bulletCount} bullets</span>
          )}
          {exp.startDate && (
            <span className="text-xs text-gray-400">{exp.startDate} — {exp.endDate || te.present}</span>
          )}
          {open ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="p-4 space-y-4">
          <button
            onClick={() => setShowPaste(p => !p)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showPaste
                ? 'bg-brand-600 border-brand-600 text-white'
                : 'bg-brand-50 border-brand-300 text-brand-700 hover:bg-brand-100'
            }`}
          >
            <Sparkles size={12} /> {te.autofill}
          </button>

          {showPaste && <PastePanel te={te} onParsed={handleParsed} />}

          {/* Basic fields */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'company',   label: te.company },
              { key: 'title',     label: te.jobTitle },
              { key: 'location',  label: te.location },
              { key: 'startDate', label: te.startDate, placeholder: '2022-01' },
              { key: 'endDate',   label: te.endDate,   placeholder: te.present },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <input
                  type="text"
                  value={form[key] || ''}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  placeholder={placeholder || ''}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
            ))}
          </div>

          {/* Tech Stack */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{te.tech}</label>
            <TechTags tech={form.tech} onAdd={addTech} onRemove={removeTech} placeholder={te.addTech} />
          </div>

          {/* Typed bullet editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500">{te.description}</label>
              {/* Type legend */}
              <div className="flex flex-wrap gap-1">
                {BULLET_TYPES.map(bt => (
                  <span key={bt.id} className={`text-xs px-1.5 py-0.5 rounded ${bt.color}`}>
                    {te.bulletTypes[bt.id]}
                  </span>
                ))}
              </div>
            </div>
            <BulletEditor bullets={bullets} onChange={setBullets} te={te} />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={handleConfirm}
              className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {saved ? <><Check size={13} /> {te.saved}</> : te.confirm}
            </button>
            <button onClick={onDelete} className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700">
              <Trash2 size={13} /> {te.delete}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ExperienceSection() {
  const { experiences, addExperience, updateExperience, deleteExperience } = useResumeStore()
  const t  = useT()
  const te = t.experience

  return (
    <div className="space-y-3">
      {experiences.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{te.empty}</p>
      )}
      {experiences.map(exp => (
        <ExperienceCard
          key={exp.id}
          exp={exp}
          te={te}
          onUpdate={patch => updateExperience(exp.id, patch)}
          onDelete={() => deleteExperience(exp.id)}
        />
      ))}
      <button
        onClick={() => addExperience({})}
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {te.add}
      </button>
    </div>
  )
}
