import { useRef, useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useAppStore } from '../../store/appStore'
import { useT } from '../../i18n'
import { parseSkillsText } from '../../services/ai'
import { Plus, Trash2, X, Sparkles, Loader2, GripVertical } from 'lucide-react'

const KEY_FIELD = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }

// ── Insertion indicators ─────────────────────────────────────────────────────

function HInsertLine() {
  return (
    <div className="relative h-0 mx-1 col-span-full">
      <div className="absolute inset-x-0 -top-px h-0.5 bg-brand-500 rounded-full" />
      <div className="absolute -left-1 -top-1.5 w-2.5 h-2.5 rounded-full bg-brand-500" />
    </div>
  )
}

function VInsertLine() {
  return <div className="w-0.5 h-5 bg-brand-500 rounded-full self-center shrink-0" />
}

// ── Paste panel ──────────────────────────────────────────────────────────────

function PastePanel({ ts, onParsed }) {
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
      const result = await parseSkillsText(provider, apiKey, model, text)
      onParsed(result.skillGroups || [])
      setText('')
    } catch {
      setError(ts.parseError)
    } finally {
      setParsing(false)
    }
  }

  return (
    <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 space-y-2 mb-4">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={ts.pastePH}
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
            ? <><Loader2 size={12} className="animate-spin" /> {ts.parsing}</>
            : <><Sparkles size={12} /> {ts.parse}</>}
        </button>
        {error && <span className="text-xs text-red-500">{error}</span>}
      </div>
    </div>
  )
}

// ── Skill tag with horizontal drag ───────────────────────────────────────────

function SkillsArea({ skills, onRemove, onReorder, ts }) {
  const dragIdx  = useRef(null)
  const [insertAt, setInsertAt] = useState(null)

  function handleDragStart(i) { dragIdx.current = i }

  function handleDragOver(e, i) {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    setInsertAt(e.clientX < rect.left + rect.width / 2 ? i : i + 1)
  }

  function handleDrop(e) {
    e.preventDefault()
    const from = dragIdx.current
    if (from === null || insertAt === null) { reset(); return }
    const to = insertAt > from ? insertAt - 1 : insertAt
    if (from !== to) {
      const next = [...skills]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      onReorder(next)
    }
    reset()
  }

  function reset() { dragIdx.current = null; setInsertAt(null) }

  const [addInput, setAddInput] = useState('')
  const { settings } = useAppStore() // not needed here but keep for consistency

  return (
    <div
      className="flex flex-wrap gap-1.5 items-center min-h-[32px]"
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
    >
      {skills.map((skill, i) => {
        const isDragging = dragIdx.current === i
        return (
          <div key={i} className="flex items-center">
            {insertAt === i && !isDragging && <VInsertLine />}
            <span
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={e => handleDragOver(e, i)}
              onDragEnd={reset}
              className={`flex items-center gap-1 text-xs bg-white border border-gray-200 text-gray-700 px-2.5 py-1 rounded-full group cursor-grab active:cursor-grabbing select-none transition-opacity ${isDragging ? 'opacity-30' : ''}`}
            >
              {skill}
              <button
                onMouseDown={e => e.stopPropagation()}
                onClick={() => onRemove(i)}
                className="text-gray-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X size={10} />
              </button>
            </span>
          </div>
        )
      })}
      {insertAt === skills.length && dragIdx.current !== null && dragIdx.current !== skills.length - 1 && (
        <VInsertLine />
      )}

      {/* Add input always at the end */}
      <AddSkillInput ts={ts} onAdd={skill => onReorder([...skills, skill])} />
    </div>
  )
}

function AddSkillInput({ ts, onAdd }) {
  const [input, setInput] = useState('')
  function handleAdd() {
    const val = input.trim()
    if (!val) return
    val.split(',').map(s => s.trim()).filter(Boolean).forEach(s => onAdd(s))
    setInput('')
  }
  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleAdd()}
        placeholder={ts.skillPH}
        className="text-xs border border-dashed border-gray-300 rounded-full px-2.5 py-1 focus:outline-none focus:border-brand-400 focus:border-solid w-28 placeholder-gray-300"
      />
      {input.trim() && (
        <button onClick={handleAdd} className="text-brand-600 hover:text-brand-800">
          <Plus size={13} />
        </button>
      )}
    </div>
  )
}

// ── Main section ─────────────────────────────────────────────────────────────

export default function SkillSection() {
  const {
    skillGroups, addSkillGroup, updateSkillGroup, deleteSkillGroup,
    reorderSkillGroups, mergeSkillGroups,
  } = useResumeStore()
  const t  = useT()
  const ts = t.skill
  const [showPaste, setShowPaste] = useState(false)

  // Category vertical drag
  const catDragIdx = useRef(null)
  const [catInsertAt, setCatInsertAt] = useState(null)

  function handleCatDragStart(i) { catDragIdx.current = i }

  function handleCatDragOver(e, i) {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    setCatInsertAt(e.clientY < rect.top + rect.height / 2 ? i : i + 1)
  }

  function handleCatDrop(e) {
    e.preventDefault()
    const from = catDragIdx.current
    if (from === null || catInsertAt === null) { resetCat(); return }
    const to = catInsertAt > from ? catInsertAt - 1 : catInsertAt
    if (from !== to) {
      const next = [...skillGroups]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      reorderSkillGroups(next)
    }
    resetCat()
  }

  function resetCat() { catDragIdx.current = null; setCatInsertAt(null) }

  function handleAddSkill(groupId, skill) {
    const group = skillGroups.find(g => g.id === groupId)
    if (!group || group.skills.includes(skill)) return
    updateSkillGroup(groupId, { skills: [...group.skills, skill] })
  }

  function handleReorderSkills(groupId, newSkills) {
    updateSkillGroup(groupId, { skills: newSkills })
  }

  return (
    <div>
      {/* Auto-fill toggle */}
      <div className="mb-4">
        <button
          onClick={() => setShowPaste(p => !p)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
            showPaste
              ? 'bg-brand-600 border-brand-600 text-white'
              : 'bg-brand-50 border-brand-300 text-brand-700 hover:bg-brand-100'
          }`}
        >
          <Sparkles size={12} /> {ts.autofill}
        </button>
      </div>

      {showPaste && (
        <PastePanel
          ts={ts}
          onParsed={groups => { mergeSkillGroups(groups); setShowPaste(false) }}
        />
      )}

      {skillGroups.length > 0 && (
        <div className="grid grid-cols-[16px_180px_1fr_auto] gap-3 pb-2 mb-1 border-b border-gray-200">
          <span />
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Category</span>
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Skills</span>
          <span className="w-4" />
        </div>
      )}

      {skillGroups.length === 0 && !showPaste && (
        <p className="text-sm text-gray-400 py-4">{ts.empty}</p>
      )}

      {/* Drop zone */}
      <div onDragOver={e => e.preventDefault()} onDrop={handleCatDrop}>
        {skillGroups.map((group, i) => {
          const isDragging = catDragIdx.current === i
          return (
            <div key={group.id}>
              {catInsertAt === i && !isDragging && <HInsertLine />}

              <div
                draggable
                onDragStart={() => handleCatDragStart(i)}
                onDragOver={e => handleCatDragOver(e, i)}
                onDragEnd={resetCat}
                className={`grid grid-cols-[16px_180px_1fr_auto] gap-3 items-center py-3 border-b border-gray-100 last:border-0 cursor-grab active:cursor-grabbing transition-opacity select-none ${isDragging ? 'opacity-30' : ''}`}
              >
                {/* Drag handle */}
                <GripVertical size={14} className="text-gray-300" />

                {/* Category name */}
                <input
                  type="text"
                  value={group.category}
                  onChange={e => updateSkillGroup(group.id, { category: e.target.value })}
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => e.stopPropagation()}
                  placeholder={ts.categoryPH}
                  className="text-sm font-semibold text-gray-700 bg-transparent border border-transparent hover:border-gray-200 focus:border-brand-400 focus:bg-white rounded-lg px-2 py-1 focus:outline-none transition-colors w-full cursor-text select-text"
                />

                {/* Skills with drag */}
                <div onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
                  <SkillsArea
                    skills={group.skills || []}
                    ts={ts}
                    onRemove={idx => updateSkillGroup(group.id, { skills: group.skills.filter((_, j) => j !== idx) })}
                    onReorder={newSkills => handleReorderSkills(group.id, newSkills)}
                  />
                </div>

                {/* Delete */}
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => { e.stopPropagation(); deleteSkillGroup(group.id) }}
                  className="text-gray-200 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {i === skillGroups.length - 1 && catInsertAt === skillGroups.length && !isDragging && (
                <HInsertLine />
              )}
            </div>
          )
        })}
      </div>

      <button
        onClick={() => addSkillGroup({})}
        className="mt-4 flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {ts.addGroup}
      </button>
    </div>
  )
}
