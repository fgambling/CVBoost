import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { APPLICATION_STATUSES, STATUS_FLOW } from '../../types'
import ResumeOutput from '../Output/ResumeOutput'
import { useT } from '../../i18n'
import { ArrowLeft, Trash2, FileText, ChevronRight } from 'lucide-react'

export default function ApplicationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getApplication, updateApplication, deleteApplication } = useAppStore()
  const candidateName = useResumeStore(s => s.basics?.name)
  const app = getApplication(id)
  const t = useT()
  const td = t.detail
  const ts = t.statuses

  const [notes, setNotes]      = useState(app?.notes || '')
  const [notesSaved, setSaved] = useState(false)

  if (!app) {
    return (
      <div className="p-8">
        <p className="text-gray-500">{td.notFound}</p>
        <Link to="/applications" className="text-brand-600 text-sm mt-2 inline-block">← {td.back}</Link>
      </div>
    )
  }

  function handleStatus(s) {
    updateApplication(id, { status: s })
  }

  function handleDeleteConfirm() {
    if (window.confirm(td.deleteConfirm)) {
      deleteApplication(id)
      navigate('/applications')
    }
  }

  function handleSaveNotes() {
    updateApplication(id, { notes })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link to="/applications" className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-700 mb-2">
            <ArrowLeft size={14} /> {td.back}
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {app.role || '—'}{app.company ? ` @ ${app.company}` : ''}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {td.created(new Date(app.appliedAt).toLocaleDateString())}
            {app.language && <> · {app.language === 'zh' ? '中文' : 'English'}</>}
          </p>
        </div>
        <button
          onClick={handleDeleteConfirm}
          className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-600"
        >
          <Trash2 size={14} /> {td.delete}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: status + notes + JD */}
        <div className="space-y-5">
          {/* Status pipeline */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">{td.status}</h3>
            <div className="space-y-1.5">
              {STATUS_FLOW.map((s, i) => {
                const meta   = APPLICATION_STATUSES[s]
                const isCurr = app.status === s
                const isDone = STATUS_FLOW.indexOf(app.status) > i && s !== 'rejected'

                return (
                  <button
                    key={s}
                    onClick={() => handleStatus(s)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isCurr ? `${meta.color} font-semibold` : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isCurr ? 'bg-current' : isDone ? 'bg-green-400' : 'bg-gray-200'
                    }`} />
                    {ts[s]}
                    {isCurr && <ChevronRight size={12} className="ml-auto" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">{td.notes}</h3>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={5}
              placeholder={td.notesPH}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
            />
            <button
              onClick={handleSaveNotes}
              className="mt-2 text-xs text-brand-600 font-medium hover:underline"
            >
              {notesSaved ? td.saved : td.saveNotes}
            </button>
          </div>

          {/* JD preview */}
          {app.jd && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <FileText size={13} /> {td.originalJD}
              </h3>
              <div className="text-xs text-gray-500 leading-relaxed max-h-48 overflow-y-auto scrollbar-thin whitespace-pre-wrap">
                {app.jd}
              </div>
            </div>
          )}
        </div>

        {/* Right: Resume/Cover/Gaps */}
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
