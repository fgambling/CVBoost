// Data structure definitions (JSDoc for IDE support)

/**
 * @typedef {Object} Basics
 * @property {string} name
 * @property {string} email
 * @property {string} phone
 * @property {string} location
 * @property {string} linkedin
 * @property {string} github
 * @property {string} website
 */

/**
 * @typedef {Object} Experience
 * @property {string} id
 * @property {string} company
 * @property {string} title
 * @property {string} startDate
 * @property {string} endDate
 * @property {string} location
 * @property {string} description
 */

/**
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} name
 * @property {string} role
 * @property {string[]} tech
 * @property {string} startDate
 * @property {string} endDate
 * @property {string} link
 * @property {string} description
 */

/**
 * @typedef {'frontend'|'backend'|'cloud'|'soft'|'language'|'other'} SkillCategory
 */

/**
 * @typedef {Object} Skill
 * @property {string} id
 * @property {string} name
 * @property {SkillCategory} category
 */

/**
 * @typedef {Object} Certification
 * @property {string} id
 * @property {string} name
 * @property {string} issuer
 * @property {string} date
 */

/**
 * @typedef {Object} Education
 * @property {string} id
 * @property {string} school
 * @property {string} degree
 * @property {string} major
 * @property {string} startDate
 * @property {string} endDate
 * @property {string} gpa
 * @property {string} notes
 */

/**
 * @typedef {'drafting'|'applied'|'replied'|'interview'|'offer'|'rejected'} ApplicationStatus
 */

/**
 * @typedef {Object} Application
 * @property {string} id
 * @property {string} company
 * @property {string} role
 * @property {string} jd
 * @property {string} generatedResume
 * @property {string} coverLetter
 * @property {string[]} gaps
 * @property {ApplicationStatus} status
 * @property {string} appliedAt
 * @property {string} notes
 * @property {string} language
 */

export const BULLET_TYPES = [
  { id: 'general',    color: 'bg-gray-100    text-gray-600'    },
  { id: 'frontend',   color: 'bg-blue-100    text-blue-700'    },
  { id: 'backend',    color: 'bg-green-100   text-green-700'   },
  { id: 'cloud',      color: 'bg-orange-100  text-orange-700'  },
  { id: 'leadership', color: 'bg-purple-100  text-purple-700'  },
  { id: 'testing',    color: 'bg-red-100     text-red-600'     },
  { id: 'agile',      color: 'bg-yellow-100  text-yellow-700'  },
  { id: 'ai',         color: 'bg-indigo-100  text-indigo-700'  },
]

export const SKILL_CATEGORIES = {
  frontend: 'Frontend',
  backend: 'Backend',
  cloud: 'Cloud / DevOps',
  soft: 'Soft Skills',
  language: 'Languages',
  other: 'Other',
}

export const APPLICATION_STATUSES = {
  drafting:  { label: 'Draft',      color: 'bg-gray-100 text-gray-600' },
  applied:   { label: 'Applied',    color: 'bg-blue-100 text-blue-700' },
  replied:   { label: 'Replied',    color: 'bg-yellow-100 text-yellow-700' },
  interview: { label: 'Interview',  color: 'bg-purple-100 text-purple-700' },
  offer:     { label: 'Offer',      color: 'bg-green-100 text-green-700' },
  rejected:  { label: 'Rejected',   color: 'bg-red-100 text-red-600' },
}

export const STATUS_FLOW = ['drafting', 'applied', 'replied', 'interview', 'offer', 'rejected']
