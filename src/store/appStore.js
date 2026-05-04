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
    stylePreferences:          '',
    stylePreferencesUpdatedAt: null,
    ...savedSettings,
  },

  // In-memory only (not persisted to localStorage) — survives navigation, resets on page refresh
  generatorDraft: {
    form:          { company: '', role: '', jd: '' },
    result:        null,
    lastAppId:     null,
    markedApplied: false,
  },
  setGeneratorDraft(patch) {
    set(s => ({ generatorDraft: { ...s.generatorDraft, ...patch } }))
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

  // --- Style learning ---
  // Fire-and-forget: compare an application's original AI output to the user-edited final version,
  // update the persistent style profile, and mark the app so we don't re-process it.
  // Silently no-ops if: app already learned-from, has no original captured, or there's no real diff.
  // Errors are caught and logged — never thrown to the caller.
  async learnFromApplication(id, callUpdateStylePreferences) {
    const app = get().applications.find(a => a.id === id)
    if (!app) return
    if (app.learnedFromEdits) return
    if (!app.originalGeneratedResume && !app.originalCoverLetter) return

    const resumeChanged = app.generatedResume && app.generatedResume !== app.originalGeneratedResume
    const coverChanged  = app.coverLetter    && app.coverLetter    !== app.originalCoverLetter
    if (!resumeChanged && !coverChanged) {
      // Nothing edited — still mark as learned so we don't keep checking
      get().updateApplication(id, { learnedFromEdits: true })
      return
    }

    const { settings } = get()
    const provider = settings.provider
    const keyField = { anthropic: 'apiKey', openai: 'openaiKey', gemini: 'geminiKey' }[provider]
    const apiKey   = settings[keyField]
    const model    = settings[`${provider}Model`]
    if (!apiKey) return

    try {
      const newProfile = await callUpdateStylePreferences({
        provider, apiKey, model,
        currentProfile: settings.stylePreferences || '',
        originalResume: app.originalGeneratedResume || '',
        editedResume:   app.generatedResume || '',
        originalCover:  app.originalCoverLetter || '',
        editedCover:    app.coverLetter || '',
      })
      get().updateSettings({
        stylePreferences:          newProfile,
        stylePreferencesUpdatedAt: new Date().toISOString(),
      })
      get().updateApplication(id, { learnedFromEdits: true })
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Style learning failed:', e?.message || e)
    }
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
    const progressCount = apps.filter(a => ['interview', 'offer'].includes(a.status)).length
    const byStatus = {}
    apps.forEach(a => {
      byStatus[a.status] = (byStatus[a.status] || 0) + 1
    })
    return {
      total: apps.length,
      todayCount,
      totalApplied,
      progressCount,
      progressRate: totalApplied > 0 ? Math.round((progressCount / totalApplied) * 100) : 0,
      byStatus,
    }
  },
}))
