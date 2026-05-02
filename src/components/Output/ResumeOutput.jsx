import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { useT } from '../../i18n'

function CopyButton({ text, t }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 transition-colors"
    >
      {copied ? <><Check size={13} /> {t.copied}</> : <><Copy size={13} /> {t.copy}</>}
    </button>
  )
}

function MarkdownRenderer({ content }) {
  const html = content
    .replace(/^### (.+)$/gm, '<h3 class="text-sm font-bold text-gray-800 mt-4 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm,  '<h2 class="text-base font-bold text-gray-900 mt-5 mb-1 border-b border-gray-200 pb-1">$1</h2>')
    .replace(/^# (.+)$/gm,   '<h1 class="text-lg font-bold text-gray-900 mb-2">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,    '<em>$1</em>')
    .replace(/^- (.+)$/gm,   '<li class="ml-4 text-sm text-gray-700 list-disc">$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 text-sm text-gray-700 list-decimal">$2</li>')
    .replace(/\n\n/g, '<br/>')

  return (
    <div
      className="prose-sm max-w-none text-gray-800 leading-relaxed"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export default function ResumeOutput({ resume, coverLetter, gaps }) {
  const t = useT()
  const to = t.output
  const [tab, setTab] = useState('resume')

  const tabs = [
    { id: 'resume', label: to.resume },
    { id: 'cover',  label: to.cover },
    { id: 'gaps',   label: `${to.gaps}${gaps?.length ? ` (${gaps.length})` : ''}` },
  ]

  const severityStyle = {
    critical: 'bg-red-50 border-red-200 text-red-700',
    moderate: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    minor:    'bg-blue-50 border-blue-200 text-blue-700',
  }

  return (
    <div>
      <div className="flex gap-2 mb-4 border-b border-gray-200">
        {tabs.map(tb => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === tb.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === 'resume' && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-gray-400">{to.markdownFmt}</span>
            <CopyButton text={resume || ''} t={to} />
          </div>
          {resume ? (
            <div className="bg-white border border-gray-200 rounded-xl p-6 min-h-64">
              <MarkdownRenderer content={resume} />
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
              {to.noResume}
            </div>
          )}
        </div>
      )}

      {tab === 'cover' && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-gray-400">{to.plainText}</span>
            <CopyButton text={coverLetter || ''} t={to} />
          </div>
          {coverLetter ? (
            <div className="bg-white border border-gray-200 rounded-xl p-6 whitespace-pre-wrap text-sm text-gray-800 leading-relaxed min-h-64">
              {coverLetter}
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
              {to.noCover}
            </div>
          )}
        </div>
      )}

      {tab === 'gaps' && (
        <div className="space-y-3">
          {!gaps || gaps.length === 0 ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center text-sm text-green-700">
              {to.noGaps}
            </div>
          ) : (
            gaps.map((g, i) => (
              <div key={i} className={`rounded-xl border p-4 ${severityStyle[g.severity] || severityStyle.minor}`}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-sm font-semibold">{g.requirement || g.gap}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize shrink-0 ${
                    g.severity === 'critical' ? 'bg-red-100 text-red-700' :
                    g.severity === 'moderate' ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-blue-100 text-blue-700'
                  }`}>
                    {g.severity}
                  </span>
                </div>
                {g.gap && g.gap !== g.requirement && (
                  <p className="text-xs mb-2 opacity-80">{g.gap}</p>
                )}
                {g.action && (
                  <div className="text-xs font-medium mt-1">💡 {g.action}</div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
