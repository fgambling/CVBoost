import { create } from 'zustand'

const STORAGE_KEY = 'cvboost_resume'

const defaultBasics = {
  name: '', email: '', phone: '', location: '', linkedin: '', github: '', website: '',
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const DEFAULT_SECTION_ORDER = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications']

// Migrate old skills [{id, name, category}] → skillGroups [{id, category, skills:[]}]
const CATEGORY_NAMES = {
  language: 'Programming Languages',
  frontend: 'Frameworks',
  backend:  'Backend',
  cloud:    'Cloud & DevOps',
  soft:     'Soft Skills',
  other:    'Other',
}
function migrateSkills(skills) {
  if (!skills || skills.length === 0) return []
  const map = {}
  skills.forEach(sk => {
    const cat = sk.category || 'other'
    if (!map[cat]) map[cat] = { id: uid(), category: CATEGORY_NAMES[cat] || cat, skills: [] }
    if (sk.name) map[cat].skills.push(sk.name)
  })
  return Object.values(map)
}

function save(state) {
  const { basics, experiences, projects, skillGroups, certifications, education, sectionOrder } = state
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ basics, experiences, projects, skillGroups, certifications, education, sectionOrder }))
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// Migrate old description string to bullets array on first open
export function descriptionToBullets(description) {
  if (!description) return []
  return description.split('\n')
    .map(l => l.replace(/^-\s*/, '').trim())
    .filter(Boolean)
    .map(text => ({ id: uid(), text, type: 'general' }))
}

const saved = load()

export const useResumeStore = create((set, get) => ({
  basics:         saved?.basics         ?? { ...defaultBasics },
  experiences:    saved?.experiences    ?? [],
  projects:       saved?.projects       ?? [],
  skillGroups:    saved?.skillGroups    ?? migrateSkills(saved?.skills ?? []),
  certifications: saved?.certifications ?? [],
  education:      saved?.education      ?? [],
  sectionOrder:   saved?.sectionOrder   ?? [...DEFAULT_SECTION_ORDER],

  setBasics(basics) {
    set({ basics })
    save(get())
  },

  // --- Experiences ---
  addExperience(exp) {
    const item = { id: uid(), company: '', title: '', startDate: '', endDate: '', location: '', bullets: [], tech: [], ...exp }
    set(s => ({ experiences: [...s.experiences, item] }))
    save(get())
  },
  updateExperience(id, patch) {
    set(s => ({ experiences: s.experiences.map(e => e.id === id ? { ...e, ...patch } : e) }))
    save(get())
  },
  deleteExperience(id) {
    set(s => ({ experiences: s.experiences.filter(e => e.id !== id) }))
    save(get())
  },

  // --- Projects ---
  addProject(proj) {
    const item = { id: uid(), name: '', role: '', tech: [], startDate: '', endDate: '', link: '', description: '', ...proj }
    set(s => ({ projects: [...s.projects, item] }))
    save(get())
  },
  updateProject(id, patch) {
    set(s => ({ projects: s.projects.map(p => p.id === id ? { ...p, ...patch } : p) }))
    save(get())
  },
  deleteProject(id) {
    set(s => ({ projects: s.projects.filter(p => p.id !== id) }))
    save(get())
  },

  // --- Skill Groups ---
  addSkillGroup(group) {
    const item = { id: uid(), category: '', skills: [], ...group }
    set(s => ({ skillGroups: [...s.skillGroups, item] }))
    save(get())
  },
  updateSkillGroup(id, patch) {
    set(s => ({ skillGroups: s.skillGroups.map(g => g.id === id ? { ...g, ...patch } : g) }))
    save(get())
  },
  deleteSkillGroup(id) {
    set(s => ({ skillGroups: s.skillGroups.filter(g => g.id !== id) }))
    save(get())
  },

  // --- Certifications ---
  addCertification(cert) {
    const item = { id: uid(), name: '', issuer: '', date: '', ...cert }
    set(s => ({ certifications: [...s.certifications, item] }))
    save(get())
  },
  updateCertification(id, patch) {
    set(s => ({ certifications: s.certifications.map(c => c.id === id ? { ...c, ...patch } : c) }))
    save(get())
  },
  deleteCertification(id) {
    set(s => ({ certifications: s.certifications.filter(c => c.id !== id) }))
    save(get())
  },

  // --- Education ---
  addEducation(edu) {
    const item = { id: uid(), school: '', degree: '', major: '', startDate: '', endDate: '', gpa: '', notes: '', ...edu }
    set(s => ({ education: [...s.education, item] }))
    save(get())
  },
  updateEducation(id, patch) {
    set(s => ({ education: s.education.map(e => e.id === id ? { ...e, ...patch } : e) }))
    save(get())
  },
  deleteEducation(id) {
    set(s => ({ education: s.education.filter(e => e.id !== id) }))
    save(get())
  },

  setSectionOrder(order) {
    set({ sectionOrder: order })
    save(get())
  },

  getSnapshot() {
    const { basics, experiences, projects, skillGroups, certifications, education, sectionOrder } = get()
    return { basics, experiences, projects, skillGroups, certifications, education, sectionOrder }
  },
}))
