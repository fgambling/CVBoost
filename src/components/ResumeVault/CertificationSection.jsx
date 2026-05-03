import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { Plus, Trash2 } from 'lucide-react'

const COL = 'grid-cols-[1fr_14rem_7rem_1.5rem]'

function CertRow({ cert, onUpdate, onDelete, tc }) {
  return (
    <div className={`grid ${COL} gap-3 items-center`}>
      <input
        type="text"
        value={cert.name || ''}
        onChange={e => onUpdate({ name: e.target.value })}
        placeholder={tc.namePlaceholder}
        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 w-full"
      />
      <input
        type="text"
        value={cert.issuer || ''}
        onChange={e => onUpdate({ issuer: e.target.value })}
        placeholder={tc.issuerPlaceholder}
        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 w-full"
      />
      <input
        type="text"
        value={cert.date || ''}
        onChange={e => onUpdate({ date: e.target.value })}
        placeholder={tc.datePlaceholder}
        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 w-full"
      />
      <button onClick={onDelete} className="text-gray-300 hover:text-red-400 transition-colors justify-self-center">
        <Trash2 size={15} />
      </button>
    </div>
  )
}

export default function CertificationSection() {
  const { certifications, addCertification, updateCertification, deleteCertification } = useResumeStore()
  const t = useT()
  const tc = t.certification

  return (
    <div className="space-y-2">
      {certifications.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{tc.empty}</p>
      )}
      {certifications.length > 0 && (
        <div className={`grid ${COL} gap-3 pb-1 border-b border-gray-200 mb-1`}>
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{tc.name}</span>
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{tc.issuer}</span>
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{tc.date}</span>
          <span />
        </div>
      )}
      {certifications.map(cert => (
        <CertRow
          key={cert.id}
          cert={cert}
          tc={tc}
          onUpdate={patch => updateCertification(cert.id, patch)}
          onDelete={() => deleteCertification(cert.id)}
        />
      ))}
      <button
        onClick={() => addCertification({})}
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium pt-1"
      >
        <Plus size={15} /> {tc.add}
      </button>
    </div>
  )
}
