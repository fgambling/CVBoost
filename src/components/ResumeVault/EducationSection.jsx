import { useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { Plus, Trash2, ChevronDown, ChevronUp, Check } from 'lucide-react'

function EduCard({ edu, onUpdate, onDelete, te }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ ...edu })
  const [saved, setSaved] = useState(false)

  function handleOpen() {
    if (open) {
      onUpdate(form)
    } else {
      setForm({ ...edu })
    }
    setOpen(o => !o)
  }

  function handleConfirm() {
    onUpdate(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const displayTitle = edu.school || te.newTitle

  const fields = [
    { key: 'school',    label: te.school },
    { key: 'degree',    label: te.degree },
    { key: 'major',     label: te.major },
    { key: 'gpa',       label: te.gpa },
    { key: 'startDate', label: te.startDate, placeholder: '2019-09' },
    { key: 'endDate',   label: te.endDate,   placeholder: '2023-06' },
  ]

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={handleOpen}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="text-sm font-medium text-gray-800">{displayTitle}</span>
        <div className="flex items-center gap-2">
          {edu.degree && <span className="text-xs text-gray-400">{edu.degree}</span>}
          {open ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {fields.map(({ key, label, placeholder }) => (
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
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">{te.notes}</label>
              <textarea
                value={form.notes || ''}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={2}
                placeholder={te.notesPlaceholder}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
              />
            </div>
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

export default function EducationSection() {
  const { education, addEducation, updateEducation, deleteEducation } = useResumeStore()
  const t = useT()
  const te = t.education

  return (
    <div className="space-y-3">
      {education.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{te.empty}</p>
      )}
      {education.map(edu => (
        <EduCard
          key={edu.id}
          edu={edu}
          te={te}
          onUpdate={patch => updateEducation(edu.id, patch)}
          onDelete={() => deleteEducation(edu.id)}
        />
      ))}
      <button
        onClick={() => addEducation({})}
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {te.add}
      </button>
    </div>
  )
}
