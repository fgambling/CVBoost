import { Check, Loader2 } from 'lucide-react'
import { useT } from '../../i18n'

export default function PipelineProgress({ currentStep, message }) {
  const t = useT()
  const { title, steps } = t.pipeline

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-5">{title}</h3>
      <div className="space-y-4">
        {steps.map(({ label, desc }, idx) => {
          const n       = idx + 1
          const done    = currentStep > n
          const active  = currentStep === n
          return (
            <div key={n} className="flex items-start gap-4">
              <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                done   ? 'bg-green-500 text-white' :
                active ? 'bg-brand-600 text-white' :
                         'bg-gray-100 text-gray-400'
              }`}>
                {done ? <Check size={14} /> : active ? <Loader2 size={14} className="animate-spin" /> : n}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-sm font-medium ${active ? 'text-brand-700' : done ? 'text-gray-700' : 'text-gray-400'}`}>
                  {label}
                </div>
                <div className={`text-xs mt-0.5 ${active ? 'text-brand-500' : 'text-gray-400'}`}>
                  {active ? message || desc : desc}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
