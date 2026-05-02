import { useResumeStore } from '../../store/resumeStore'
import { useT } from '../../i18n'
import { Plus, Trash2 } from 'lucide-react'

function CertRow({ cert, onUpdate, onDelete, tc }) {
  return (
    <div className="flex gap-3 items-center border border-gray-200 rounded-lg p-3">
      <input
        type="text"
        value={cert.name || ''}
        onChange={e => onUpdate({ name: e.target.value })}
        placeholder={tc.namePlaceholder}
        className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <input
        type="text"
        value={cert.issuer || ''}
        onChange={e => onUpdate({ issuer: e.target.value })}
        placeholder={tc.issuerPlaceholder}
        className="w-40 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <input
        type="text"
        value={cert.date || ''}
        onChange={e => onUpdate({ date: e.target.value })}
        placeholder={tc.datePlaceholder}
        className="w-28 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <button onClick={onDelete} className="text-gray-300 hover:text-red-400 transition-colors">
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
    <div className="space-y-3">
      {certifications.length === 0 && (
        <p className="text-sm text-gray-400 py-2">{tc.empty}</p>
      )}
      <div className="grid grid-cols-3 gap-2 text-xs font-medium text-gray-400 px-3">
        <span>{tc.name}</span>
        <span>{tc.issuer}</span>
        <span>{tc.date}</span>
      </div>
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
        className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium"
      >
        <Plus size={15} /> {tc.add}
      </button>
    </div>
  )
}
