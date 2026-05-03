import { useEffect, useRef, useState } from 'react'
import { Copy, Check, Printer, Highlighter } from 'lucide-react'

function printResume(html, name) {
  // Post-process h3 elements containing ' | ' into flex title/date rows
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  doc.querySelectorAll('h3').forEach(h3 => {
    const idx = h3.textContent.indexOf(' | ')
    if (idx < 0) return
    const title = h3.textContent.slice(0, idx)
    const date  = h3.textContent.slice(idx + 3)
    const wrapper = doc.createElement('div')
    wrapper.className = 'entry-row'
    const titleEl = doc.createElement('span')
    titleEl.className = 'entry-title'
    titleEl.textContent = title
    const dateEl = doc.createElement('span')
    dateEl.className = 'entry-date'
    dateEl.textContent = date
    wrapper.append(titleEl, dateEl)
    h3.replaceWith(wrapper)
  })
  const processed = doc.body.innerHTML

  const win = window.open('', '_blank')
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${name || 'Resume'}</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:780px;margin:32px auto;font-size:11.5pt;line-height:1.55;color:#111;padding:0 24px}
  h1{font-size:20pt;margin:0 0 4px}
  h2{font-size:12pt;border-bottom:1px solid #ccc;padding-bottom:3px;margin:18px 0 6px}
  .entry-row{display:flex;justify-content:space-between;align-items:baseline;margin:14px 0 2px}
  .entry-title{font-size:11pt;font-weight:600}
  .entry-date{font-size:10pt;color:#555;font-weight:400}
  p{margin:3px 0}
  ul,ol{margin:4px 0;padding-left:22px}
  li{margin:2px 0}
  strong{font-weight:600}
  em{color:#555}
  @media print{body{margin:16px;padding:0}}
</style></head><body>${processed}</body></html>`)
  win.document.close()
  setTimeout(() => { win.print() }, 300)
}

function printCoverLetter(text, name) {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
  const win = window.open('', '_blank')
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${name ? `Cover Letter — ${name}` : 'Cover Letter'}</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:680px;margin:48px auto;font-size:11.5pt;line-height:1.7;color:#111;padding:0 24px}
  @media print{body{margin:24px;padding:0}}
</style></head><body>${escaped}</body></html>`)
  win.document.close()
  setTimeout(() => { win.print() }, 300)
}

// Highlight keywords in plain text, returns array of React nodes.
// split() with a capturing group puts matches at odd indices.
function highlightText(text, keywords) {
  if (!keywords?.length || !text) return [text]
  const escaped = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  return text.split(regex).map((part, i) =>
    i % 2 === 1
      ? <mark key={i} className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">{part}</mark>
      : part
  )
}

import { useT } from '../../i18n'
import RichEditor, { htmlToPlainText } from './RichEditor'

function CopyButton({ getText, t }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard.writeText(getText())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 transition-colors">
      {copied ? <><Check size={13} /> {t.copied}</> : <><Copy size={13} /> {t.copy}</>}
    </button>
  )
}

function AutoSaveIndicator({ show, label }) {
  return (
    <span className={`text-xs text-green-500 transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0'}`}>
      <Check size={11} className="inline mr-0.5" />{label}
    </span>
  )
}

export default function ResumeOutput({ resume, coverLetter, gaps, onUpdateResume, onUpdateCoverLetter, candidateName, keywords, headerAction }) {
  const t  = useT()
  const to = t.output
  const [tab, setTab] = useState('resume')

  const [localResume, setLocalResume] = useState(resume || '')
  const [localCover,  setLocalCover]  = useState(coverLetter || '')
  const [savedResume, setSavedResume] = useState(false)
  const [savedCover,  setSavedCover]  = useState(false)
  const [highlighted, setHighlighted] = useState(false)
  const [editorKey,   setEditorKey]   = useState(0)

  useEffect(() => {
    setLocalResume(resume || '')
    setEditorKey(k => k + 1)   // remount editor so Tiptap starts fresh
  }, [resume])
  useEffect(() => { setLocalCover(coverLetter || '') }, [coverLetter])

  const resumeTimer = useRef(null)
  const coverTimer  = useRef(null)

  function handleResumeChange(val) {
    setLocalResume(val)
    if (!onUpdateResume) return
    clearTimeout(resumeTimer.current)
    resumeTimer.current = setTimeout(() => {
      onUpdateResume(val)
      setSavedResume(true)
      setTimeout(() => setSavedResume(false), 2000)
    }, 600)
  }

  function handleCoverChange(val) {
    setLocalCover(val)
    if (!onUpdateCoverLetter) return
    clearTimeout(coverTimer.current)
    coverTimer.current = setTimeout(() => {
      onUpdateCoverLetter(val)
      setSavedCover(true)
      setTimeout(() => setSavedCover(false), 2000)
    }, 600)
  }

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
      <div className="flex items-center mb-4 border-b border-gray-200">
        <div className="flex gap-2 flex-1">
          {tabs.map(tb => (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === tb.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>
        {headerAction && <div className="pb-1">{headerAction}</div>}
      </div>

      {/* ── Resume ── */}
      {tab === 'resume' && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Select text to format</span>
              <AutoSaveIndicator show={savedResume} label={to.autoSaved} />
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => printResume(localResume, candidateName)}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 transition-colors"
              >
                <Printer size={13} /> {to.exportPdf}
              </button>
              <CopyButton getText={() => htmlToPlainText(localResume)} t={to} />
            </div>
          </div>
          {localResume ? (
            <div className="border border-gray-200 rounded-xl p-6 bg-white">
              <RichEditor key={editorKey} content={localResume} onChange={handleResumeChange} />
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
              {to.noResume}
            </div>
          )}
        </div>
      )}

      {/* ── Cover Letter ── */}
      {tab === 'cover' && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {!highlighted && <span className="text-xs text-gray-400">{to.plainText}</span>}
              <AutoSaveIndicator show={savedCover} label={to.autoSaved} />
            </div>
            <div className="flex items-center gap-3">
              {keywords?.length > 0 && (
                <button
                  onClick={() => setHighlighted(h => !h)}
                  className={`flex items-center gap-1 text-xs transition-colors ${
                    highlighted
                      ? 'text-yellow-600 hover:text-yellow-800'
                      : 'text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <Highlighter size={13} />
                  {highlighted ? to.highlightOff : to.highlightOn}
                </button>
              )}
              <button
                onClick={() => printCoverLetter(localCover, candidateName)}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 transition-colors"
              >
                <Printer size={13} /> {to.exportPdf}
              </button>
              <CopyButton getText={() => localCover} t={to} />
            </div>
          </div>

          {highlighted ? (
            <div className="w-full min-h-[400px] border border-yellow-300 rounded-xl p-5 text-sm text-gray-800 leading-relaxed bg-white whitespace-pre-wrap">
              {localCover.split('\n').map((line, i, arr) => (
                <span key={i}>
                  {highlightText(line, keywords)}
                  {i < arr.length - 1 && '\n'}
                </span>
              ))}
            </div>
          ) : (
            <textarea
              value={localCover}
              onChange={e => handleCoverChange(e.target.value)}
              placeholder={to.noCover}
              className="w-full min-h-[400px] border border-gray-200 rounded-xl p-5 text-sm text-gray-800 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white scrollbar-thin"
            />
          )}
        </div>
      )}

      {/* ── Gap Analysis ── */}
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
                {g.gap && g.gap !== g.requirement && <p className="text-xs mb-2 opacity-80">{g.gap}</p>}
                {g.action && <div className="text-xs font-medium mt-1">💡 {g.action}</div>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
