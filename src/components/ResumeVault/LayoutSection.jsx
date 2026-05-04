import { useRef, useState } from 'react'
import { useResumeStore, DEFAULT_LAYOUT_OPTIONS } from '../../store/resumeStore'
import { useT } from '../../i18n'
import {
  GripVertical, AlignLeft, Wrench, Briefcase,
  Code2, GraduationCap, Award, Pin, RotateCcw, ChevronDown, ChevronUp,
} from 'lucide-react'

const ICONS = {
  summary:        AlignLeft,
  skills:         Wrench,
  experience:     Briefcase,
  projects:       Code2,
  education:      GraduationCap,
  certifications: Award,
}

const DEFAULT_ORDER = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications']

// Sections that have format options
const HAS_OPTIONS = new Set(['experience', 'projects', 'skills'])

function InsertionLine() {
  return (
    <div className="relative h-0 mx-1">
      <div className="absolute inset-x-0 -top-px h-0.5 bg-brand-500 rounded-full" />
      <div className="absolute -left-1 -top-1.5 w-2.5 h-2.5 rounded-full bg-brand-500" />
    </div>
  )
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <div
        onClick={() => onChange(!checked)}
        className={`w-8 h-4 rounded-full transition-colors relative ${checked ? 'bg-brand-500' : 'bg-gray-200'}`}
      >
        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </div>
      <span className="text-xs text-gray-600">{label}</span>
    </label>
  )
}

function SegmentedControl({ value, options, onChange }) {
  return (
    <div className="flex rounded-lg border border-gray-200 overflow-hidden w-fit">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
            value === opt.value
              ? 'bg-brand-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function FormatOptions({ sectionId, layoutOptions, setLayoutOptions, tl }) {
  const lo = {
    experience: { ...DEFAULT_LAYOUT_OPTIONS.experience, ...(layoutOptions?.experience ?? {}) },
    projects:   { ...DEFAULT_LAYOUT_OPTIONS.projects,   ...(layoutOptions?.projects   ?? {}) },
    skills:     { ...DEFAULT_LAYOUT_OPTIONS.skills,     ...(layoutOptions?.skills     ?? {}) },
  }
  const tfo = tl.formatOptions

  if (sectionId === 'experience') {
    return (
      <div className="px-4 pb-3 space-y-3 border-t border-gray-50 pt-3">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-gray-500">{tfo.headerLine}</span>
          <SegmentedControl
            value={lo.experience.headerLine}
            options={[
              { value: 'title-date',   label: tfo.titleDate },
              { value: 'company-date', label: tfo.companyDate },
            ]}
            onChange={v => setLayoutOptions({ experience: { headerLine: v } })}
          />
          <p className="text-xs text-gray-400">
            {lo.experience.headerLine === 'title-date'
              ? tfo.titleDateDesc
              : tfo.companyDateDesc}
          </p>
        </div>
        <Toggle
          checked={lo.experience.showTech}
          onChange={v => setLayoutOptions({ experience: { showTech: v } })}
          label={tfo.showTech}
        />
      </div>
    )
  }

  if (sectionId === 'projects') {
    return (
      <div className="px-4 pb-3 border-t border-gray-50 pt-3">
        <Toggle
          checked={lo.projects.showTech}
          onChange={v => setLayoutOptions({ projects: { showTech: v } })}
          label={tfo.showTech}
        />
      </div>
    )
  }

  if (sectionId === 'skills') {
    return (
      <div className="px-4 pb-3 space-y-1.5 border-t border-gray-50 pt-3">
        <Toggle
          checked={lo.skills.showCategory}
          onChange={v => setLayoutOptions({ skills: { showCategory: v } })}
          label={tfo.showCategory}
        />
        <p className="text-xs text-gray-400">
          {lo.skills.showCategory ? tfo.showCategoryOnDesc : tfo.showCategoryOffDesc}
        </p>
      </div>
    )
  }

  return null
}

export default function LayoutSection() {
  const { sectionOrder, setSectionOrder, layoutOptions, setLayoutOptions } = useResumeStore()
  const t = useT()
  const tl = t.layout

  const dragIndex = useRef(null)
  const [insertAt, setInsertAt] = useState(null)
  const [expandedSection, setExpanded] = useState(null)

  function handleDragStart(index) { dragIndex.current = index }
  function handleDragEnd()        { dragIndex.current = null; setInsertAt(null) }

  function handleDragOver(e, index) {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    setInsertAt(e.clientY < rect.top + rect.height / 2 ? index : index + 1)
  }

  function handleDrop(e) {
    e.preventDefault()
    if (dragIndex.current === null || insertAt === null) { handleDragEnd(); return }
    const from = dragIndex.current
    const to   = insertAt > from ? insertAt - 1 : insertAt
    if (from !== to) {
      const next = [...sectionOrder]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      setSectionOrder(next)
    }
    handleDragEnd()
  }

  return (
    <div className="max-w-sm">
      <p className="text-sm text-gray-500 mb-5">{tl.subtitle}</p>

      {/* Fixed header block */}
      <div className="flex items-center gap-3 px-4 py-3 mb-2 rounded-xl bg-gray-50 border border-dashed border-gray-200">
        <Pin size={14} className="text-gray-300 shrink-0" />
        <span className="text-sm text-gray-400">{tl.header}</span>
      </div>

      <div onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
        {sectionOrder.map((sectionId, index) => {
          const Icon      = ICONS[sectionId]
          const label     = tl.sections[sectionId]
          const isDragging = dragIndex.current === index
          const hasOpts   = HAS_OPTIONS.has(sectionId)
          const isExpanded = expandedSection === sectionId

          return (
            <div key={sectionId}>
              {insertAt === index && !isDragging && <InsertionLine />}

              <div
                className={`my-1.5 rounded-xl border bg-white transition-opacity border-gray-200 hover:border-gray-300
                  ${isDragging ? 'opacity-30' : 'opacity-100'}
                `}
              >
                {/* Drag row */}
                <div
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={e => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className="flex items-center gap-3 px-4 py-3 select-none cursor-grab active:cursor-grabbing"
                >
                  <GripVertical size={16} className="text-gray-300 shrink-0" />
                  <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 shrink-0">
                    {Icon && <Icon size={14} className="text-gray-500" />}
                  </div>
                  <span className="text-sm font-medium text-gray-700 flex-1">{label}</span>
                  <span className="text-xs text-gray-300 tabular-nums w-4 text-right">{index + 1}</span>
                  {hasOpts && (
                    <button
                      onClick={() => setExpanded(isExpanded ? null : sectionId)}
                      className="ml-1 text-gray-400 hover:text-gray-700 transition-colors"
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}
                </div>

                {/* Format options panel */}
                {hasOpts && isExpanded && (
                  <FormatOptions
                    sectionId={sectionId}
                    layoutOptions={layoutOptions}
                    setLayoutOptions={setLayoutOptions}
                    tl={tl}
                  />
                )}
              </div>

              {index === sectionOrder.length - 1 && insertAt === sectionOrder.length && !isDragging && (
                <InsertionLine />
              )}
            </div>
          )
        })}
      </div>

      <button
        onClick={() => setSectionOrder([...DEFAULT_ORDER])}
        className="mt-4 flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
      >
        <RotateCcw size={12} /> {tl.reset}
      </button>
    </div>
  )
}
