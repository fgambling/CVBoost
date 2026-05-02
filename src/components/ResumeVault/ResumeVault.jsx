import { useState } from 'react'
import BasicsSection from './BasicsSection'
import ExperienceSection from './ExperienceSection'
import ProjectSection from './ProjectSection'
import SkillSection from './SkillSection'
import EducationSection from './EducationSection'
import CertificationSection from './CertificationSection'
import LayoutSection from './LayoutSection'
import { useT } from '../../i18n'
import { User, Briefcase, GraduationCap, Code2, Award, Wrench, LayoutDashboard } from 'lucide-react'

export default function ResumeVault() {
  const t = useT()
  const tv = t.vault
  const [activeTab, setActiveTab] = useState('basics')

  const TABS = [
    { id: 'basics',         label: tv.tabs.basics,         icon: User,          component: BasicsSection },
    { id: 'experience',     label: tv.tabs.experience,     icon: Briefcase,     component: ExperienceSection },
    { id: 'education',      label: tv.tabs.education,      icon: GraduationCap, component: EducationSection },
    { id: 'projects',       label: tv.tabs.projects,       icon: Code2,         component: ProjectSection },
    { id: 'skills',         label: tv.tabs.skills,         icon: Wrench,        component: SkillSection },
    { id: 'certifications', label: tv.tabs.certifications, icon: Award,          component: CertificationSection },
    { id: 'layout',         label: tv.tabs.layout,         icon: LayoutDashboard, component: LayoutSection },
  ]

  const active = TABS.find(tab => tab.id === activeTab)
  const ActiveComponent = active?.component

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{tv.title}</h1>
      <p className="text-gray-500 text-sm mb-6">{tv.subtitle}</p>

      <div className="flex gap-2 mb-6 border-b border-gray-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Icon size={15} strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  )
}
