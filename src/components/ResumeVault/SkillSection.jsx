import { useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { Plus, Trash2, X } from 'lucide-react'

function SkillTag({ name, onRemove }) {
  return (
    <span className="flex items-center gap-1 text-sm bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
      {name}
      <button onClick={onRemove} className="text-gray-400 hover:text-red-400 transition-colors">
        <X size={11} />
      </button>
    </span>
  )
}

function SkillGroup({ group, onUpdateCategory, onAddSkill, onRemoveSkill, onDelete, ts }) {
  const [input, setInput] = useState('')

  function handleAdd() {
    const val = input.trim()
    if (!val) return
    // support comma-separated bulk input
    const items = val.split(',').map(s => s.trim()).filter(Boolean)
    items.forEach(s => onAddSkill(s))
    setInput('')
  }

  return (
    <div className="border border-gray-200 rounded-xl p-4 space-y-3">
      {/* Category name */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={group.category}
          onChange={e => onUpdateCategory(e.target.value)}
          placeholder={ts.categoryPH}
          className="flex-1 font-semibold text-sm text-gray-800 border-0 border-b border-gray-200 focus:border-brand-400 focus:outline-none pb-0.5 bg-transparent"
        />
        <button
          onClick={onDelete}
          className="text-gray-300 hover:text-red-400 transition-colors shrink-0"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Skills */}
      <div className="flex flex-wrap gap-2">
        {(group.skills || []).map((skill, i) => (
          <SkillTag key={i} name={skill} onRemove={() => onRemoveSkill(i)} />
        ))}
        {/* Inline add input */}
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder={ts.skillPH}
            className="text-sm border border-gray-200 rounded-full px-3 py-1 focus:outline-none focus:ring-2 focus:ring-brand-400 w-36"
          />
          <button
            onClick={handleAdd}
            className="text-brand-600 hover:text-brand-800 transition-colors"
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      {/* Output preview */}
      {group.category && group.skills?.length > 0 && (
        <p className="text-xs text-gray-400 font-mono truncate">
          {group.category}: {group.skills.join(', ')}
        </p>
      )}
    </div>
  )
}

export default function SkillSection() {
  const { skillGroups, addSkillGroup, updateSkillGroup, deleteSkillGroup } = useResumeStore()
  const t  = useT()
  const ts = t.skill

  function handleAddSkill(groupId, skill) {
    const group = skillGroups.find(g => g.id === groupId)
    if (!group) return
    if (group.skills.includes(skill)) return
    updateSkillGroup(groupId, { skills: [...group.skills, skill] })
  }

  function handleRemoveSkill(groupId, index) {
    const group = skillGroups.find(g => g.id === groupId)
    if (!group) return
    const skills = group.skills.filter((_, i) => i !== index)
    updateSkillGroup(groupId, { skills })
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400">{ts.outputHint}</p>

      {skillGroups.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{ts.empty}</p>
      )}

      {skillGroups.map(group => (
        <SkillGroup
          key={group.id}
          group={group}
          ts={ts}
          onUpdateCategory={cat => updateSkillGroup(group.id, { category: cat })}
          onAddSkill={skill => handleAddSkill(group.id, skill)}
          onRemoveSkill={i => handleRemoveSkill(group.id, i)}
          onDelete={() => deleteSkillGroup(group.id)}
        />
      ))}

      <button
        onClick={() => addSkillGroup({})}
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {ts.addGroup}
      </button>
    </div>
  )
}
