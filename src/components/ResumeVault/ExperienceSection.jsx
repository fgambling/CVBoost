import { useRef, useState } from 'react'
import { useResumeStore, descriptionToBullets } from '../../store/resumeStore'
import { useAppStore } from '../../store/appStore'
import { useT } from '../../i18n'
import { parseExperienceText } from '../../services/ai'
import { Plus, Trash2, ChevronDown, ChevronUp, Check, Sparkles, Loader2, X, GitBranch } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// ── Tech tags (for TechStack field) ──────────────────────────────────────────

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

// ── Variant editor (sub-rows below a bullet) ─────────────────────────────────

function VariantRow({ variant, onChange, onDelete, textPH, tagsPH }) {
  const [tagsInput, setTagsInput] = useState(variant.techTags?.join(', ') || '')

  function handleTagsBlur() {
    const tags = tagsInput.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    onChange({ ...variant, techTags: tags })
  }

  return (
    <div className="flex items-start gap-2 pl-7 py-1">
      <GitBranch size={12} className="text-gray-300 mt-2 shrink-0" />
      {/* Tech tags */}
      <input
        type="text"
        value={tagsInput}
        onChange={e => setTagsInput(e.target.value)}
        onBlur={handleTagsBlur}
        placeholder={tagsPH}
        className="w-36 shrink-0 text-xs border border-dashed border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-400 font-mono"
      />
      {/* Variant text */}
      <input
        type="text"
        value={variant.text}
        onChange={e => onChange({ ...variant, text: e.target.value })}
        placeholder={textPH}
        className="flex-1 min-w-0 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-gray-50"
      />
      <button onClick={onDelete} className="text-gray-200 hover:text-red-400 transition-colors mt-1.5 shrink-0">
        <X size={13} />
      </button>
    </div>
  )
}

// ── Bullet row with optional variants ────────────────────────────────────────

function BulletRow({ bullet, onChange, onDelete, onEnter, onBackspace, inputRef, te }) {
  const variants = bullet.variants || []
  const hasVariants = variants.length > 0
  const [showVariants, setShowVariants] = useState(hasVariants)

  function handleKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); onEnter() }
    if (e.key === 'Backspace' && bullet.text === '') { e.preventDefault(); onBackspace() }
  }

  function addVariant() {
    const v = { id: uid(), text: '', techTags: [] }
    onChange({ ...bullet, variants: [...variants, v] })
    setShowVariants(true)
  }

  function updateVariant(idx, updated) {
    const next = [...variants]
    next[idx] = updated
    onChange({ ...bullet, variants: next })
  }

  function removeVariant(idx) {
    onChange({ ...bullet, variants: variants.filter((_, i) => i !== idx) })
  }

  return (
    <div>
      {/* Main bullet row */}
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
        {/* Variant toggle */}
        <button
          onClick={() => hasVariants ? setShowVariants(v => !v) : addVariant()}
          title={te.addVariant}
          className={`shrink-0 flex items-center gap-0.5 text-xs px-1.5 py-1 rounded transition-colors ${
            hasVariants
              ? 'text-indigo-500 hover:text-indigo-700'
              : 'text-gray-300 hover:text-indigo-400'
          }`}
        >
          <GitBranch size={12} />
          {hasVariants && (
            <span className="font-medium">{variants.length}</span>
          )}
        </button>
        <button onClick={onDelete} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
          <X size={13} />
        </button>
      </div>

      {/* Variants */}
      {showVariants && (
        <div className="mt-1 space-y-1 border-l-2 border-indigo-100 ml-5">
          {variants.length === 0 && (
            <p className="text-xs text-gray-400 pl-7 py-1">{te.variantHint}</p>
          )}
          {variants.map((v, idx) => (
            <VariantRow
              key={v.id}
              variant={v}
              tagsPH={te.variantTagsPH}
              textPH={te.variantTextPH}
              onChange={updated => updateVariant(idx, updated)}
              onDelete={() => removeVariant(idx)}
            />
          ))}
          <button
            onClick={addVariant}
            className="text-xs text-indigo-500 hover:text-indigo-700 font-medium pl-7 py-0.5"
          >
            {te.addVariant}
          </button>
        </div>
      )}
    </div>
  )
}

// ── Bullet editor ─────────────────────────────────────────────────────────────

function BulletEditor({ bullets, onChange, te }) {
  const refs = useRef([])

  function update(i, updated) {
    const next = [...bullets]
    next[i] = updated
    onChange(next)
  }

  function addBullet(afterIndex) {
    const next = [...bullets]
    const newBullet = { id: uid(), text: '', variants: [] }
    next.splice(afterIndex + 1, 0, newBullet)
    onChange(next)
    setTimeout(() => refs.current[afterIndex + 1]?.focus(), 0)
  }

  function removeBullet(i) {
    if (bullets.length === 1) { onChange([{ id: uid(), text: '', variants: [] }]); return }
    const next = bullets.filter((_, idx) => idx !== i)
    onChange(next)
    setTimeout(() => refs.current[Math.max(0, i - 1)]?.focus(), 0)
  }

  return (
    <div className="space-y-2">
      {bullets.map((b, i) => (
        <BulletRow
          key={b.id}
          bullet={b}
          inputRef={el => refs.current[i] = el}
          te={te}
          onChange={updated => update(i, updated)}
          onEnter={() => addBullet(i)}
          onBackspace={() => removeBullet(i)}
          onDelete={() => removeBullet(i)}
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

// ── Paste panel ───────────────────────────────────────────────────────────────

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

// ── Experience card ───────────────────────────────────────────────────────────

function ExperienceCard({ exp, onUpdate, onDelete, te }) {
  function initBullets() {
    if (exp.bullets && exp.bullets.length > 0) return exp.bullets
    if (exp.description) return descriptionToBullets(exp.description)
    return [{ id: uid(), text: '', variants: [] }]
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
    if (parsedBullets?.length > 0) {
      setBullets(parsedBullets.map(b =>
        typeof b === 'string'
          ? { id: uid(), text: b, variants: [] }
          : { variants: [], ...b }
      ))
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

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{te.tech}</label>
            <TechTags tech={form.tech} onAdd={addTech} onRemove={removeTech} placeholder={te.addTech} />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">{te.description}</label>
            <div className="flex items-start gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-3 text-xs text-indigo-600 leading-relaxed">
              <GitBranch size={12} className="mt-0.5 shrink-0" />
              <span>{te.variantCallout}</span>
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

// ── Section ───────────────────────────────────────────────────────────────────

export default function ExperienceSection() {
  const { experiences, addExperience, updateExperience, deleteExperience } = useResumeStore()
  const t  = useT()
  const te = t.experience

  const sorted = [...experiences].sort((a, b) => {
    const da = a.startDate || '0000-00'
    const db = b.startDate || '0000-00'
    return db.localeCompare(da)
  })

  return (
    <div className="space-y-3">
      {sorted.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{te.empty}</p>
      )}
      {sorted.map(exp => (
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
