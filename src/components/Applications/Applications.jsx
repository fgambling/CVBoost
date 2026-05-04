import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { updateStylePreferences } from '../../services/ai'
import { APPLICATION_STATUSES } from '../../types'
import { useT } from '../../i18n'
import { Search, Wand2, AlertTriangle, ChevronDown, Check, Trash2, Plus, X, ArrowUpDown } from 'lucide-react'

const ALL = 'all'

function relativeDate(iso) {
  if (!iso) return ''
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7)  return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const FINAL_STATUSES = new Set(['applied', 'interview', 'offer'])

function StatusPicker({ appId, current, ts }) {
  const updateApplication    = useAppStore(s => s.updateApplication)
  const learnFromApplication = useAppStore(s => s.learnFromApplication)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const meta = APPLICATION_STATUSES[current] || APPLICATION_STATUSES.drafting

  useEffect(() => {
    if (!open) return
    function onOut(e) { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onOut)
    return () => document.removeEventListener('mousedown', onOut)
  }, [open])

  function handlePick(key) {
    updateApplication(appId, { status: key })
    setOpen(false)
    if (FINAL_STATUSES.has(key)) {
      learnFromApplication(appId, updateStylePreferences)
    }
  }

  return (
    <div ref={ref} className="relative shrink-0" onClick={e => e.stopPropagation()}>
      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${meta.color} hover:opacity-80 transition-opacity`}
      >
        {ts[current] || current}
        <ChevronDown size={10} />
      </button>
      {open && (
        <div className="absolute top-full mt-1 right-0 z-20 bg-white border border-gray-200 rounded-xl shadow-lg py-1 min-w-[130px]">
          {Object.entries(APPLICATION_STATUSES).map(([key, m]) => (
            <button
              key={key}
              onClick={() => handlePick(key)}
              className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors ${key === current ? m.color : 'text-gray-600'}`}
            >
              {ts[key]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const severityStyle = {
  critical: 'bg-red-50 border-red-200 text-red-700',
  moderate: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  minor:    'bg-blue-50 border-blue-200 text-blue-700',
}

function ExpandedPanel({ app }) {
  const { updateApplication } = useAppStore()
  const t  = useT()
  const ta = t.applications
  const td = t.detail
  const to = t.output

  const [tab, setTab]      = useState('resume')
  const [newNote, setNew]  = useState('')
  const inputRef = useRef(null)

  function parseNotes(raw) {
    if (!raw) return []
    if (Array.isArray(raw)) return raw
    if (typeof raw === 'string' && raw.trim()) return [{ id: '0', text: raw }]
    return []
  }

  const notes = parseNotes(app.notes)

  function saveNotes(list) {
    updateApplication(app.id, { notes: list })
  }

  function addNote() {
    const text = newNote.trim()
    if (!text) return
    saveNotes([...notes, { id: Date.now().toString(), text }])
    setNew('')
    inputRef.current?.focus()
  }

  function deleteNote(id) {
    saveNotes(notes.filter(n => n.id !== id))
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addNote() }
  }

  const TABS = [
    ['resume', ta.tabResume],
    ['cover',  ta.tabCover],
    ['gaps',   `${ta.tabGaps}${app.gaps?.length ? ` (${app.gaps.length})` : ''}`],
    ['jd',     ta.tabJD],
    ['notes',  td.notes],
  ]

  return (
    <div className="border-t border-gray-100 flex flex-col">
      <div className="flex border-b border-gray-100 px-5">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
              tab === id ? 'border-brand-500 text-brand-700' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="p-5 overflow-y-auto max-h-72 scrollbar-thin">
        {tab === 'resume' && (
          app.generatedResume
            ? <div className="text-xs text-gray-700 leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: app.generatedResume }} />
            : <p className="text-xs text-gray-400">{ta.noContent}</p>
        )}
        {tab === 'cover' && (
          app.coverLetter
            ? <pre className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap font-sans">{app.coverLetter}</pre>
            : <p className="text-xs text-gray-400">{ta.noContent}</p>
        )}
        {tab === 'jd' && (
          app.jd
            ? <pre className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap font-sans">{app.jd}</pre>
            : <p className="text-xs text-gray-400">{ta.noContent}</p>
        )}
        {tab === 'gaps' && (
          !app.gaps?.length
            ? <p className="text-xs text-green-600">{to.noGaps}</p>
            : <div className="space-y-2">
                {app.gaps.map((g, i) => (
                  <div key={i} className={`rounded-lg border p-3 ${severityStyle[g.severity] || severityStyle.minor}`}>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold">{g.requirement || g.gap}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium capitalize shrink-0 ${
                        g.severity === 'critical' ? 'bg-red-100 text-red-700' :
                        g.severity === 'moderate' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-blue-100 text-blue-700'
                      }`}>{g.severity}</span>
                    </div>
                    {g.gap && g.gap !== g.requirement && <p className="text-xs opacity-75 mb-1">{g.gap}</p>}
                    {g.action && <p className="text-xs font-medium">💡 {g.action}</p>}
                  </div>
                ))}
              </div>
        )}
        {tab === 'notes' && (
          <div className="space-y-2">
            {notes.length === 0 && (
              <p className="text-xs text-gray-400 mb-3">{td.notesPH}</p>
            )}
            {notes.map(note => (
              <div key={note.id} className="flex items-start gap-2 group">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gray-300 shrink-0" />
                <span className="flex-1 text-sm text-gray-700 leading-relaxed">{note.text}</span>
                <button
                  onClick={() => deleteNote(note.id)}
                  className="shrink-0 text-gray-200 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 mt-0.5"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100 mt-3">
              <input
                ref={inputRef}
                value={newNote}
                onChange={e => setNew(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={td.addNote}
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
              <button
                onClick={addNote}
                disabled={!newNote.trim()}
                className="flex items-center gap-1 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-lg text-xs font-medium transition-colors"
              >
                <Plus size={13} /> {td.add}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Applications() {
  const applications = useAppStore(s => s.applications)
  const { deleteApplication } = useAppStore()
  const t  = useT()
  const ta = t.applications
  const ts = t.statuses
  const td = t.detail

  const [search, setSearch]       = useState('')
  const [filterStatus, setFilter] = useState(ALL)
  const [expandedId, setExpanded] = useState(null)
  const [sortAsc, setSortAsc]     = useState(false)

  const filtered = [...applications]
    .sort((a, b) => {
      const ta = new Date(a.appliedAt || 0).getTime()
      const tb = new Date(b.appliedAt || 0).getTime()
      return sortAsc ? ta - tb : tb - ta
    })
    .filter(app => {
      const matchStatus = filterStatus === ALL || app.status === filterStatus
      const q = search.toLowerCase()
      const matchSearch = !q || app.company?.toLowerCase().includes(q) || app.role?.toLowerCase().includes(q)
      return matchStatus && matchSearch
    })

  const counts = {}
  applications.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1 })

  function handleDelete(e, appId) {
    e.stopPropagation()
    if (window.confirm(td.deleteConfirm)) {
      deleteApplication(appId)
      if (expandedId === appId) setExpanded(null)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{ta.title}</h1>
          <p className="text-sm text-gray-400 mt-0.5">{ta.totalRecords(applications.length)}</p>
        </div>
        <Link
          to="/generate"
          className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Wand2 size={15} /> {ta.new}
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={ta.searchPH}
            className="pl-8 pr-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 w-52"
          />
        </div>
        <button
          onClick={() => setSortAsc(a => !a)}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <ArrowUpDown size={12} />
          {sortAsc ? ta.sortOldest : ta.sortNewest}
        </button>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setFilter(ALL)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === ALL ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {ta.all}{applications.length > 0 && <span className="ml-1 opacity-60">{applications.length}</span>}
          </button>
          {Object.entries(APPLICATION_STATUSES).map(([key, meta]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterStatus === key ? meta.color + ' ring-1 ring-current' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {ts[key]}{counts[key] > 0 && <span className="ml-1 opacity-60">{counts[key]}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <Wand2 size={32} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400 text-sm">{applications.length === 0 ? ta.noApps : ta.noResults}</p>
          {applications.length === 0 && (
            <Link to="/generate" className="mt-3 inline-block text-brand-600 text-sm hover:underline">{ta.new} →</Link>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(app => {
            const hasGaps = app.gaps?.length > 0
            const isOpen  = expandedId === app.id
            return (
              <div
                key={app.id}
                className={`bg-white border rounded-xl overflow-hidden transition-colors ${isOpen ? 'border-brand-300 shadow-sm' : 'border-gray-200 hover:border-gray-300'}`}
              >
                {/* Row */}
                <div
                  className="flex items-center gap-4 px-5 py-4 cursor-pointer select-none"
                  onClick={() => setExpanded(isOpen ? null : app.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900 text-sm truncate">{app.role || ta.untitled}</div>
                    <div className="text-xs text-gray-500 truncate mt-0.5">{app.company || '—'}</div>
                  </div>

                  <StatusPicker appId={app.id} current={app.status} ts={ts} />

                  {hasGaps && (
                    <span className="flex items-center gap-1 text-xs text-amber-600 shrink-0">
                      <AlertTriangle size={11} /> {app.gaps.length}
                    </span>
                  )}

                  <span className="text-xs text-gray-400 shrink-0 w-16 text-right">
                    {relativeDate(app.appliedAt)}
                  </span>

                  <button
                    onClick={e => handleDelete(e, app.id)}
                    className="shrink-0 text-gray-300 hover:text-red-400 transition-colors p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {isOpen && <ExpandedPanel app={app} />}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
