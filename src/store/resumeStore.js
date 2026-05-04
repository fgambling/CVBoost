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

export const DEFAULT_LAYOUT_OPTIONS = {
  experience: {
    headerLine: 'title-date', // 'title-date' → ### Title | Date / Company below
                               // 'company-date' → ### Company | Date / Title below
    showTech: true,
  },
  projects: {
    showTech: true,
  },
  skills: {
    showCategory: true, // false → flat comma-separated list of all skills
  },
}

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
  const { basics, summary, experiences, projects, skillGroups, certifications, education, sectionOrder, maxProjects, layoutOptions } = state
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ basics, summary, experiences, projects, skillGroups, certifications, education, sectionOrder, maxProjects, layoutOptions }))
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
    .map(text => ({ id: uid(), text, variants: [] }))
}

const saved = load()

export const useResumeStore = create((set, get) => ({
  basics:         saved?.basics         ?? { ...defaultBasics },
  summary:        saved?.summary        ?? '',
  experiences:    saved?.experiences    ?? [],
  projects:       saved?.projects       ?? [],
  skillGroups:    saved?.skillGroups    ?? migrateSkills(saved?.skills ?? []),
  certifications: saved?.certifications ?? [],
  education:      saved?.education      ?? [],
  maxProjects:    Math.min(saved?.maxProjects ?? 1, 3),
  sectionOrder:   saved?.sectionOrder   ?? [...DEFAULT_SECTION_ORDER],
  layoutOptions:  saved?.layoutOptions  ?? { ...DEFAULT_LAYOUT_OPTIONS },

  setBasics(basics) {
    set({ basics })
    save(get())
  },

  setSummary(summary) {
    set({ summary })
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
  reorderSkillGroups(groups) {
    set({ skillGroups: groups })
    save(get())
  },
  // Merge parsed groups atomically — new groups always appended to end
  mergeSkillGroups(parsedGroups) {
    set(s => {
      const groups = [...s.skillGroups]
      parsedGroups.forEach(parsed => {
        const idx = groups.findIndex(g => g.category.toLowerCase() === parsed.category.toLowerCase())
        if (idx >= 0) {
          groups[idx] = { ...groups[idx], skills: [...new Set([...groups[idx].skills, ...parsed.skills])] }
        } else {
          groups.push({ id: uid(), category: parsed.category, skills: parsed.skills })
        }
      })
      return { skillGroups: groups }
    })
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

  bulkImport(parsed) {
    function uid2() { return Math.random().toString(36).slice(2) + Date.now().toString(36) }
    const experiences = (parsed.experiences || []).map(e => ({
      id: uid2(), company: e.company || '', title: e.title || '',
      startDate: e.startDate || '', endDate: e.endDate || '', location: e.location || '',
      tech: e.tech || [],
      bullets: (e.bullets || []).map((b, i) => ({
        id: b.id || `b${i + 1}`,
        text: typeof b === 'string' ? b : (b.text || ''),
        variants: b.variants || [],
      })),
    }))
    const projects = (parsed.projects || []).map(p => ({
      id: uid2(), name: p.name || '', role: p.role || '', tech: p.tech || [],
      startDate: p.startDate || '', endDate: p.endDate || '', link: p.link || '',
      bullets: (p.bullets || []).map(b => typeof b === 'string' ? b : (b.text || '')),
    }))
    const skillGroups = (parsed.skillGroups || []).map(g => ({
      id: uid2(), category: g.category || '', skills: g.skills || [],
    }))
    const education = (parsed.education || []).map(e => ({
      id: uid2(), school: e.school || '', degree: e.degree || '', major: e.major || '',
      startDate: e.startDate || '', endDate: e.endDate || '', gpa: e.gpa || '', notes: e.notes || '',
    }))
    const certifications = (parsed.certifications || []).map(c => ({
      id: uid2(), name: c.name || '', issuer: c.issuer || '', date: c.date || '',
    }))
    set(s => ({
      basics: parsed.basics ? { ...s.basics, ...parsed.basics } : s.basics,
      summary: parsed.summary || s.summary,
      experiences: experiences.length ? experiences : s.experiences,
      projects:    projects.length    ? projects    : s.projects,
      skillGroups: skillGroups.length ? skillGroups : s.skillGroups,
      education:   education.length   ? education   : s.education,
      certifications: certifications.length ? certifications : s.certifications,
    }))
    save(get())
  },

  setSectionOrder(order) {
    set({ sectionOrder: order })
    save(get())
  },

  setMaxProjects(n) {
    set({ maxProjects: Math.min(n, 3) })
    save(get())
  },

  setLayoutOptions(patch) {
    set(s => ({
      layoutOptions: {
        ...DEFAULT_LAYOUT_OPTIONS,
        ...s.layoutOptions,
        ...Object.fromEntries(
          Object.entries(patch).map(([k, v]) => [k, { ...(s.layoutOptions?.[k] ?? {}), ...v }])
        ),
      },
    }))
    save(get())
  },

  getSnapshot() {
    const { basics, summary, experiences, projects, skillGroups, certifications, education, sectionOrder, maxProjects, layoutOptions } = get()
    return { basics, summary, experiences, projects, skillGroups, certifications, education, sectionOrder, maxProjects, layoutOptions }
  },
}))
