import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { APPLICATION_STATUSES } from '../../types'
import { useT } from '../../i18n'
import { Search, Wand2 } from 'lucide-react'

const ALL = 'all'

export default function Applications() {
  const applications = useAppStore(s => s.applications)
  const t = useT()
  const ta = t.applications
  const ts = t.statuses
  const [search, setSearch]       = useState('')
  const [filterStatus, setFilter] = useState(ALL)

  const filtered = applications.filter(app => {
    const matchStatus = filterStatus === ALL || app.status === filterStatus
    const q = search.toLowerCase()
    const matchSearch = !q || app.company?.toLowerCase().includes(q) || app.role?.toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{ta.title}</h1>
          <p className="text-sm text-gray-400 mt-1">{ta.totalRecords(applications.length)}</p>
        </div>
        <Link
          to="/generate"
          className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Wand2 size={15} /> {ta.new}
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={ta.searchPH}
            className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setFilter(ALL)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === ALL ? 'bg-gray-900 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {ta.all}
          </button>
          {Object.entries(APPLICATION_STATUSES).map(([key, meta]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterStatus === key ? meta.color + ' ring-1 ring-current' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {ts[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <Wand2 size={32} className="text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-sm">
            {applications.length === 0 ? ta.noApps : ta.noResults}
          </p>
          {applications.length === 0 && (
            <Link to="/generate" className="mt-3 inline-block text-brand-600 text-sm hover:underline">
              {ta.new} →
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">{ta.colRole}</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">{ta.colCompany}</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">{ta.colStatus}</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">{ta.colDate}</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">{ta.colGaps}</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(app => {
                const meta = APPLICATION_STATUSES[app.status]
                return (
                  <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-gray-800">{app.role || ta.untitled}</td>
                    <td className="px-5 py-3.5 text-gray-600">{app.company || ta.untitled}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${meta.color}`}>
                        {ts[app.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">
                      {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : ta.untitled}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {app.gaps?.length > 0 ? (
                        <span className="text-amber-600">{ta.gap(app.gaps.length)}</span>
                      ) : ta.untitled}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/applications/${app.id}`} className="text-xs text-brand-600 hover:underline font-medium">
                        {ta.view}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
