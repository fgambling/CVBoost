import { create } from 'zustand'

const APP_KEY = 'cvboost_app'
const SETTINGS_KEY = 'cvboost_settings'

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function loadApp() {
  try {
    const raw = localStorage.getItem(APP_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveApp(applications) {
  localStorage.setItem(APP_KEY, JSON.stringify(applications))
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

const savedApp = loadApp()
const rawSettings = loadSettings()

// Migrate old gemini model IDs that had date suffixes
if (rawSettings?.geminiModel && /preview|gemini-2\.0|gemini-1\.5/.test(rawSettings.geminiModel)) {
  rawSettings.geminiModel = 'gemini-2.5-flash'
}

const savedSettings = rawSettings

export const useAppStore = create((set, get) => ({
  applications: savedApp?.applications ?? [],
  settings: {
    provider:        'anthropic',
    apiKey:          '',              // Anthropic
    openaiKey:       '',              // OpenAI
    geminiKey:       '',              // Google Gemini
    anthropicModel:  'claude-opus-4-7',
    openaiModel:     'gpt-4o',
    geminiModel:     'gemini-2.5-flash',
    uiLanguage:      'en',
    defaultLanguage: 'en',
    ...savedSettings,
  },

  // --- Applications ---
  addApplication(app) {
    const item = {
      id: uid(),
      company: '',
      role: '',
      jd: '',
      generatedResume: '',
      coverLetter: '',
      gaps: [],
      status: 'drafting',
      appliedAt: new Date().toISOString(),
      notes: '',
      language: 'en',
      ...app,
    }
    set(s => ({ applications: [item, ...s.applications] }))
    saveApp({ applications: get().applications })
    return item.id
  },

  updateApplication(id, patch) {
    set(s => ({
      applications: s.applications.map(a => a.id === id ? { ...a, ...patch } : a),
    }))
    saveApp({ applications: get().applications })
  },

  deleteApplication(id) {
    set(s => ({ applications: s.applications.filter(a => a.id !== id) }))
    saveApp({ applications: get().applications })
  },

  getApplication(id) {
    return get().applications.find(a => a.id === id)
  },

  // --- Settings ---
  updateSettings(patch) {
    set(s => ({ settings: { ...s.settings, ...patch } }))
    saveSettings(get().settings)
  },

  // --- Export ---
  exportAll() {
    const { applications, settings } = get()
    const now = new Date().toISOString()
    const blob = new Blob(
      [JSON.stringify({ applications, exportedAt: now }, null, 2)],
      { type: 'application/json' }
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cvboost-backup-${now.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    const newSettings = { ...settings, lastExportedAt: now }
    set({ settings: newSettings })
    saveSettings(newSettings)
  },

  importAll(data) {
    if (data.applications) {
      set({ applications: data.applications })
      saveApp({ applications: data.applications })
    }
  },

  // --- Stats ---
  getStats() {
    const apps = get().applications
    const today = new Date().toISOString().slice(0, 10)
    const todayCount = apps.filter(a => a.appliedAt?.slice(0, 10) === today && a.status !== 'drafting').length
    const totalApplied = apps.filter(a => a.status !== 'drafting').length
    const repliedCount = apps.filter(a => ['replied', 'interview', 'offer'].includes(a.status)).length
    const byStatus = {}
    apps.forEach(a => {
      byStatus[a.status] = (byStatus[a.status] || 0) + 1
    })
    return {
      total: apps.length,
      todayCount,
      totalApplied,
      repliedCount,
      replyRate: totalApplied > 0 ? Math.round((repliedCount / totalApplied) * 100) : 0,
      byStatus,
    }
  },
}))
