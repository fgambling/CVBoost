import { useRef, useState } from 'react'
import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import {
  GripVertical, AlignLeft, Wrench, Briefcase,
  Code2, GraduationCap, Award, Pin, RotateCcw,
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

function InsertionLine() {
  return (
    <div className="relative h-0 mx-1">
      <div className="absolute inset-x-0 -top-px h-0.5 bg-brand-500 rounded-full" />
      <div className="absolute -left-1 -top-1.5 w-2.5 h-2.5 rounded-full bg-brand-500" />
    </div>
  )
}

export default function LayoutSection() {
  const { sectionOrder, setSectionOrder } = useResumeStore()
  const t = useT()
  const tl = t.layout

  const dragIndex = useRef(null)
  // insertAt: the position (0..n) where the dragged card will land
  const [insertAt, setInsertAt] = useState(null)

  function handleDragStart(index) {
    dragIndex.current = index
  }

  function handleDragOver(e, index) {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    setInsertAt(e.clientY < midY ? index : index + 1)
  }

  function handleDragEnd() {
    dragIndex.current = null
    setInsertAt(null)
  }

  function handleDrop(e) {
    e.preventDefault()
    if (dragIndex.current === null || insertAt === null) {
      handleDragEnd()
      return
    }

    const from = dragIndex.current
    // Inserting the item at `insertAt` after it has been removed from `from`.
    // If insertAt is after `from`, the effective index shifts by 1.
    const to = insertAt > from ? insertAt - 1 : insertAt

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

      {/* Drop zone wrapping all cards */}
      <div
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
      >
        {sectionOrder.map((sectionId, index) => {
          const Icon = ICONS[sectionId]
          const label = tl.sections[sectionId]
          const isDragging = dragIndex.current === index

          return (
            <div key={sectionId}>
              {/* Insertion line ABOVE this card */}
              {insertAt === index && !isDragging && <InsertionLine />}

              <div
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={e => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 px-4 py-3 my-1.5 rounded-xl border bg-white
                  select-none cursor-grab active:cursor-grabbing transition-opacity
                  border-gray-200 hover:border-gray-300 hover:shadow-sm
                  ${isDragging ? 'opacity-30' : 'opacity-100'}
                `}
              >
                <GripVertical size={16} className="text-gray-300 shrink-0" />
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 shrink-0">
                  {Icon && <Icon size={14} className="text-gray-500" />}
                </div>
                <span className="text-sm font-medium text-gray-700 flex-1">{label}</span>
                <span className="text-xs text-gray-300 tabular-nums w-4 text-right">{index + 1}</span>
              </div>

              {/* Insertion line AFTER last card */}
              {index === sectionOrder.length - 1 && insertAt === sectionOrder.length && !isDragging && (
                <InsertionLine />
              )}
            </div>
          )
        })}
      </div>

      {/* Reset */}
      <button
        onClick={() => setSectionOrder([...DEFAULT_ORDER])}
        className="mt-4 flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
      >
        <RotateCcw size={12} /> {tl.reset}
      </button>
    </div>
  )
}
