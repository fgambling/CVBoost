import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Wand2, BriefcaseBusiness, Settings, Zap,
} from 'lucide-react'
import { useT } from '../../i18n'
import { useAppStore } from '../../store/appStore'

export default function Sidebar() {
  const t = useT()
  const { settings, updateSettings } = useAppStore()

  const nav = [
    { to: '/',             icon: LayoutDashboard,  label: t.nav.dashboard },
    { to: '/vault',        icon: FileText,          label: t.nav.vault },
    { to: '/generate',     icon: Wand2,             label: t.nav.generate },
    { to: '/applications', icon: BriefcaseBusiness, label: t.nav.applications },
    { to: '/settings',     icon: Settings,          label: t.nav.settings },
  ]

  return (
    <aside className="w-56 shrink-0 bg-white border-r border-gray-200 flex flex-col min-h-screen">
      {/* Logo */}
      <div className="flex items-center gap-2 px-5 py-5 border-b border-gray-100">
        <Zap className="text-brand-600" size={22} />
        <span className="font-bold text-lg tracking-tight text-brand-700">CVBoost</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-0.5">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <Icon size={18} strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Language toggle */}
      <div className="px-4 pb-3 flex gap-1.5">
        {['en', 'zh'].map(lang => (
          <button
            key={lang}
            onClick={() => updateSettings({ uiLanguage: lang })}
            className={`flex-1 py-1 rounded-md text-xs font-medium transition-colors ${
              settings.uiLanguage === lang
                ? 'bg-brand-600 text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {lang === 'en' ? 'EN' : '中文'}
          </button>
        ))}
      </div>

      <div className="px-5 py-3 text-xs text-gray-400 border-t border-gray-100">
        {t.nav.storedLocally}
      </div>
    </aside>
  )
}
