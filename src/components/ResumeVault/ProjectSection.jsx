import { useRef, useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useAppStore } from '../../store/appStore'
import { useT } from '../../i18n'
import { parseProjectText } from '../../services/ai'
import { Plus, Trash2, ChevronDown, ChevronUp, X, Check, Sparkles, Loader2 } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

// Convert stored string ("- a\n- b") to bullets array (["a","b"])
function toBullets(str) {
  if (!str) return ['']
  const lines = str.split('\n').map(l => l.replace(/^-\s*/, '').trim()).filter(Boolean)
  return lines.length > 0 ? lines : ['']
}

// Convert bullets array back to string
function fromBullets(bullets) {
  return bullets
    .map(b => (typeof b === 'string' ? b : b?.text ?? ''))
    .filter(b => b.trim())
    .map(b => `- ${b.trim()}`)
    .join('\n')
}

function BulletEditor({ bullets, onChange, placeholder }) {
  const refs = useRef([])

  function update(i, val) {
    const next = [...bullets]
    next[i] = val
    onChange(next)
  }

  function handleKeyDown(e, i) {
    if (e.key === 'Enter') {
      e.preventDefault()
      const next = [...bullets]
      next.splice(i + 1, 0, '')
      onChange(next)
      // focus the new bullet after render
      setTimeout(() => refs.current[i + 1]?.focus(), 0)
    }
    if (e.key === 'Backspace' && bullets[i] === '' && bullets.length > 1) {
      e.preventDefault()
      const next = bullets.filter((_, idx) => idx !== i)
      onChange(next)
      setTimeout(() => refs.current[Math.max(0, i - 1)]?.focus(), 0)
    }
  }

  function addBullet() {
    onChange([...bullets, ''])
    setTimeout(() => refs.current[bullets.length]?.focus(), 0)
  }

  function removeBullet(i) {
    if (bullets.length === 1) { onChange(['']); return }
    onChange(bullets.filter((_, idx) => idx !== i))
  }

  return (
    <div className="space-y-1.5">
      {bullets.map((b, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="text-gray-300 mt-2 text-sm select-none">—</span>
          <input
            ref={el => refs.current[i] = el}
            type="text"
            value={b}
            onChange={e => update(i, e.target.value)}
            onKeyDown={e => handleKeyDown(e, i)}
            placeholder={i === 0 ? placeholder : ''}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
          {bullets.length > 1 && (
            <button onClick={() => removeBullet(i)} className="text-gray-300 hover:text-red-400 mt-2 transition-colors">
              <X size={13} />
            </button>
          )}
        </div>
      ))}
      <button
        onClick={addBullet}
        className="text-xs text-brand-600 hover:text-brand-800 font-medium pl-5"
      >
        + Add bullet
      </button>
    </div>
  )
}

function PastePanel({ tp, onParsed }) {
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
      const result = await parseProjectText(provider, apiKey, model, text)
      onParsed(result)
      setText('')
    } catch {
      setError(tp.parseError)
    } finally {
      setParsing(false)
    }
  }

  return (
    <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 space-y-2">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={tp.pastePH}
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
            ? <><Loader2 size={12} className="animate-spin" /> {tp.parsing}</>
            : <><Sparkles size={12} /> {tp.parse}</>}
        </button>
        {error && <span className="text-xs text-red-500">{error}</span>}
      </div>
    </div>
  )
}

function ProjectCard({ proj, onUpdate, onDelete, tp }) {
  const [open, setOpen]           = useState(false)
  const [form, setForm]           = useState({ ...proj })
  const [bullets, setBullets]     = useState([''])
  const [techInput, setTechInput] = useState('')
  const [saved, setSaved]         = useState(false)
  const [showPaste, setShowPaste] = useState(false)

  function handleOpen() {
    if (open) {
      onUpdate({ ...form, description: fromBullets(bullets) })
    } else {
      setForm({ ...proj })
      setBullets(toBullets(proj.description))
    }
    setOpen(o => !o)
  }

  function handleConfirm() {
    onUpdate({ ...form, description: fromBullets(bullets) })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleParsed(parsed) {
    const { bullets: parsedBullets, description, ...rest } = parsed
    setForm(f => ({ ...f, ...rest }))
    if (parsedBullets?.length > 0) {
      setBullets(parsedBullets)
    } else if (description) {
      setBullets(toBullets(description))
    }
    setShowPaste(false)
  }

  function addTech() {
    const t = techInput.trim()
    if (!t) return
    setForm(f => ({ ...f, tech: [...(f.tech || []), t] }))
    setTechInput('')
  }

  function removeTech(idx) {
    setForm(f => {
      const tech = [...(f.tech || [])]
      tech.splice(idx, 1)
      return { ...f, tech }
    })
  }

  const title = proj.name || tp.newTitle

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={handleOpen}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="text-sm font-medium text-gray-800">{title}</span>
        <div className="flex items-center gap-2">
          {(proj.tech || []).slice(0, 3).map(t => (
            <span key={t} className="text-xs bg-brand-100 text-brand-700 px-1.5 py-0.5 rounded">{t}</span>
          ))}
          {open ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="p-4 space-y-3">
          <button
            onClick={() => setShowPaste(p => !p)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showPaste
                ? 'bg-brand-600 border-brand-600 text-white'
                : 'bg-brand-50 border-brand-300 text-brand-700 hover:bg-brand-100'
            }`}
          >
            <Sparkles size={12} /> {tp.autofill}
          </button>

          {showPaste && <PastePanel tp={tp} onParsed={handleParsed} />}

          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'name',      label: tp.name },
              { key: 'role',      label: tp.role },
              { key: 'startDate', label: tp.startDate, placeholder: '2023-01' },
              { key: 'endDate',   label: tp.endDate },
              { key: 'link',      label: tp.link, wide: true, placeholder: 'https://github.com/...' },
            ].map(({ key, label, placeholder, wide }) => (
              <div key={key} className={wide ? 'col-span-2' : ''}>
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

          {/* Tech tags */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{tp.tech}</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {(form.tech || []).map((tech, i) => (
                <span key={i} className="flex items-center gap-1 text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">
                  {tech}
                  <button onClick={() => removeTech(i)}><X size={10} /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={techInput}
                onChange={e => setTechInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTech()}
                placeholder={tp.addTech}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
              <button onClick={addTech} className="text-xs text-brand-600 font-medium px-2">{tp.add}</button>
            </div>
          </div>

          {/* Bullet description */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">{tp.description}</label>
            <BulletEditor
              bullets={bullets}
              onChange={setBullets}
              placeholder={tp.bulletPH}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={handleConfirm}
              className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {saved ? <><Check size={13} /> {tp.saved}</> : tp.confirm}
            </button>
            <button onClick={onDelete} className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700">
              <Trash2 size={13} /> {tp.delete}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProjectSection() {
  const { projects, addProject, updateProject, deleteProject, maxProjects, setMaxProjects } = useResumeStore()
  const t  = useT()
  const tp = t.project
  const total = projects.length

  return (
    <div className="space-y-3">
      {/* Max projects selector */}
      {total > 0 && (
        <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
          <span className="text-xs font-medium text-gray-500">{tp.maxProjectsLabel}</span>
          <div className="flex gap-1">
            {Array.from({ length: Math.min(total, 3) }, (_, i) => i + 1).map(n => (
              <button
                key={n}
                onClick={() => setMaxProjects(n)}
                className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                  maxProjects === n
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-400">/ {total} total</span>
        </div>
      )}

      {projects.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{tp.empty}</p>
      )}
      {projects.map(proj => (
        <ProjectCard
          key={proj.id}
          proj={proj}
          tp={tp}
          onUpdate={patch => updateProject(proj.id, patch)}
          onDelete={() => deleteProject(proj.id)}
        />
      ))}
      <button
        onClick={() => addProject({})}
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {tp.addProject}
      </button>
    </div>
  )
}
