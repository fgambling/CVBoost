import { useAppStore } from '../../store/appStore'
import { useResumeStore } from '../../store/resumeStore'
import { APPLICATION_STATUSES } from '../../types'
import { useT } from '../../i18n'
import { Link } from 'react-router-dom'
import { Wand2, TrendingUp, Send, MessageSquare, Calendar } from 'lucide-react'

function computeStats(applications) {
  const today = new Date().toISOString().slice(0, 10)
  const todayCount = applications.filter(a => a.appliedAt?.slice(0, 10) === today && a.status !== 'drafting').length
  const totalApplied = applications.filter(a => a.status !== 'drafting').length
  const repliedCount = applications.filter(a => ['replied', 'interview', 'offer'].includes(a.status)).length
  const byStatus = {}
  applications.forEach(a => { byStatus[a.status] = (byStatus[a.status] || 0) + 1 })
  return {
    total: applications.length,
    todayCount,
    totalApplied,
    repliedCount,
    replyRate: totalApplied > 0 ? Math.round((repliedCount / totalApplied) * 100) : 0,
    byStatus,
  }
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg mb-3 bg-brand-50 text-brand-700">
        <TrendingUp size={18} />
      </div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-600 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  )
}

function StatusBar({ byStatus, t, tStatuses }) {
  const statuses = Object.keys(APPLICATION_STATUSES)
  const total = statuses.reduce((sum, s) => sum + (byStatus[s] || 0), 0)
  if (total === 0) return null

  const colors = APPLICATION_STATUSES
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 col-span-2">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">{t.statusBreakdown}</h3>
      <div className="space-y-2.5">
        {statuses.map(s => {
          const count = byStatus[s] || 0
          const pct = total > 0 ? Math.round((count / total) * 100) : 0
          const meta = colors[s]
          return (
            <div key={s} className="flex items-center gap-3">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium w-20 text-center ${meta.color}`}>
                {tStatuses[s]}
              </span>
              <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-sm text-gray-600 w-8 text-right">{count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const applications = useAppStore(s => s.applications)
  const basics = useResumeStore(s => s.basics)
  const stats = computeStats(applications)
  const t = useT()
  const td = t.dashboard
  const ts = t.statuses

  const recent = applications.slice(0, 5)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {basics.name ? td.welcome(basics.name.split(' ')[0]) : td.title}
        </h1>
        <p className="text-gray-500 text-sm mt-1">{td.subtitle}</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={td.todayApps}    value={stats.todayCount} />
        <StatCard label={td.totalApplied} value={stats.totalApplied} />
        <StatCard label={td.replyRate}    value={`${stats.replyRate}%`} sub={td.replied(stats.repliedCount)} />
        <StatCard label={td.totalRecords} value={stats.total} sub={td.inclDrafts} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <StatusBar byStatus={stats.byStatus} t={td} tStatuses={ts} />

        {/* Recent activity */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700">{td.recentApps}</h3>
            <Link to="/applications" className="text-xs text-brand-600 hover:underline">{td.viewAll}</Link>
          </div>
          {recent.length === 0 ? (
            <div className="text-center py-8">
              <Send size={28} className="text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-400">{td.noApps}</p>
              <Link to="/generate" className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-600 hover:underline">
                <Wand2 size={12} /> {td.generateFirst}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recent.map(app => {
                const meta = APPLICATION_STATUSES[app.status]
                return (
                  <Link
                    key={app.id}
                    to={`/applications/${app.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{app.role || td.untitled}</div>
                      <div className="text-xs text-gray-400 truncate">{app.company}</div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${meta.color}`}>
                      {ts[app.status]}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">{td.quickActions}</h3>
          <div className="space-y-2">
            <Link to="/generate" className="flex items-center gap-3 p-3 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100 transition-colors">
              <Wand2 size={16} className="text-brand-600" />
              <span className="text-sm text-brand-700 font-medium">{td.actionGenerate}</span>
            </Link>
            <Link to="/vault" className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
              <Calendar size={16} className="text-gray-500" />
              <span className="text-sm text-gray-700">{td.actionVault}</span>
            </Link>
            <Link to="/applications" className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
              <MessageSquare size={16} className="text-gray-500" />
              <span className="text-sm text-gray-700">{td.actionStatus}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
