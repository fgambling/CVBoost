import { useRef, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { APPLICATION_STATUSES, STATUS_FLOW } from '../../types'
import ResumeOutput from '../Output/ResumeOutput'
import { useT } from '../../i18n'
import { ArrowLeft, Trash2, FileText, Check, ChevronDown, ChevronUp } from 'lucide-react'

export default function ApplicationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getApplication, updateApplication, deleteApplication } = useAppStore()
  const candidateName = useResumeStore(s => s.basics?.name)
  const app = getApplication(id)
  const t  = useT()
  const td = t.detail
  const ts = t.statuses

  const [notes, setNotes]     = useState(app?.notes || '')
  const [notesSaved, setSaved] = useState(false)
  const [jdOpen, setJdOpen]   = useState(false)
  const notesTimer = useRef(null)

  if (!app) {
    return (
      <div className="p-8">
        <p className="text-gray-500">{td.notFound}</p>
        <Link to="/applications" className="text-brand-600 text-sm mt-2 inline-block">← {td.back}</Link>
      </div>
    )
  }

  const currentIdx = STATUS_FLOW.indexOf(app.status)
  const meta = APPLICATION_STATUSES[app.status] || APPLICATION_STATUSES.drafting

  function handleStatus(s) {
    updateApplication(id, { status: s })
  }

  function handleDeleteConfirm() {
    if (window.confirm(td.deleteConfirm)) {
      deleteApplication(id)
      navigate('/applications')
    }
  }

  function handleNotesChange(val) {
    setNotes(val)
    clearTimeout(notesTimer.current)
    notesTimer.current = setTimeout(() => {
      updateApplication(id, { notes: val })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }, 600)
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <Link to="/applications" className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-700 transition-colors">
          <ArrowLeft size={13} /> {td.back}
        </Link>
        <button
          onClick={handleDeleteConfirm}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors"
        >
          <Trash2 size={13} /> {td.delete}
        </button>
      </div>

      <div className="flex items-end gap-3 mb-1">
        <h1 className="text-2xl font-bold text-gray-900">
          {app.role || '—'}{app.company ? ` @ ${app.company}` : ''}
        </h1>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium mb-0.5 ${meta.color}`}>
          {ts[app.status] || app.status}
        </span>
      </div>
      <p className="text-sm text-gray-400 mb-6">
        {td.created(new Date(app.appliedAt).toLocaleDateString())}
        {app.language && <> · {app.language === 'zh' ? '中文' : 'English'}</>}
      </p>

      {/* Status stepper */}
      <div className="bg-white border border-gray-200 rounded-xl px-6 py-4 mb-6">
        <div className="flex items-center">
          {STATUS_FLOW.map((s, i) => {
            const isCurr = app.status === s
            const isDone = currentIdx > i && s !== 'rejected'
            const sm = APPLICATION_STATUSES[s]
            return (
              <div key={s} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={() => handleStatus(s)}
                  className={`flex flex-col items-center gap-1 group transition-colors ${isCurr ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                    isCurr ? `${sm.color} border-current` :
                    isDone ? 'bg-green-100 border-green-300 text-green-600' :
                             'bg-gray-50 border-gray-200 text-gray-300 group-hover:border-gray-400'
                  }`}>
                    {isDone
                      ? <Check size={12} />
                      : <span className="w-2 h-2 rounded-full bg-current" />
                    }
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${
                    isCurr ? 'text-gray-900' : isDone ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {ts[s]}
                  </span>
                </button>
                {i < STATUS_FLOW.length - 1 && (
                  <div className={`flex-1 h-px mx-2 mb-5 ${isDone ? 'bg-green-200' : 'bg-gray-200'}`} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-4">
          {/* Notes */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{td.notes}</h3>
              <span className={`text-xs text-green-500 transition-opacity duration-300 ${notesSaved ? 'opacity-100' : 'opacity-0'}`}>
                <Check size={11} className="inline mr-0.5" />{td.saved}
              </span>
            </div>
            <textarea
              value={notes}
              onChange={e => handleNotesChange(e.target.value)}
              rows={6}
              placeholder={td.notesPH}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
            />
          </div>

          {/* JD collapsible */}
          {app.jd && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <button
                onClick={() => setJdOpen(o => !o)}
                className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <FileText size={12} /> {td.originalJD}
                </span>
                {jdOpen ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
              </button>
              {jdOpen && (
                <div className="px-5 pb-4 text-xs text-gray-500 leading-relaxed max-h-64 overflow-y-auto scrollbar-thin whitespace-pre-wrap border-t border-gray-100">
                  {app.jd}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Resume output */}
        <div className="col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <ResumeOutput
              resume={app.generatedResume}
              coverLetter={app.coverLetter}
              gaps={app.gaps}
              candidateName={candidateName}
              onUpdateResume={val => updateApplication(id, { generatedResume: val })}
              onUpdateCoverLetter={val => updateApplication(id, { coverLetter: val })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
