// Multi-provider AI pipeline (Anthropic, OpenAI, Gemini)
import { DEFAULT_LAYOUT_OPTIONS } from '../store/resumeStore'

const PROVIDER_CONFIG = {
  anthropic: {
    label:        'Claude (Anthropic)',
    defaultModel: 'claude-opus-4-7',
    models: [
      { id: 'claude-opus-4-7',           labelEn: 'Claude Opus 4 (Most capable)', labelZh: 'Claude Opus 4（最强）' },
      { id: 'claude-sonnet-4-6',         labelEn: 'Claude Sonnet 4 (Recommended)', labelZh: 'Claude Sonnet 4（推荐）' },
      { id: 'claude-haiku-4-5-20251001', labelEn: 'Claude Haiku 4 (Fastest)',      labelZh: 'Claude Haiku 4（最快）' },
    ],
  },
  openai: {
    label:        'GPT (OpenAI)',
    defaultModel: 'gpt-4o',
    models: [
      { id: 'gpt-4o',      labelEn: 'GPT-4o',             labelZh: 'GPT-4o' },
      { id: 'gpt-4o-mini', labelEn: 'GPT-4o mini (Cheaper)', labelZh: 'GPT-4o mini（便宜）' },
      { id: 'o3-mini',     labelEn: 'o3-mini',             labelZh: 'o3-mini' },
    ],
  },
  gemini: {
    label:        'Gemini (Google)',
    defaultModel: 'gemini-2.5-flash',
    models: [
      { id: 'gemini-2.5-flash', labelEn: 'Gemini 2.5 Flash (Free tier)', labelZh: 'Gemini 2.5 Flash（免费层可用）' },
      { id: 'gemini-2.5-pro',   labelEn: 'Gemini 2.5 Pro (Paid)',        labelZh: 'Gemini 2.5 Pro（需付费）' },
    ],
  },
}

async function callAI(provider, apiKey, userContent, systemPrompt, model, temperature) {
  const cfg = PROVIDER_CONFIG[provider]
  const resolvedModel = model || cfg?.defaultModel

  if (provider === 'anthropic') {
    const body = {
      model: resolvedModel,
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    }
    if (temperature !== undefined) body.temperature = temperature
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `Anthropic error ${res.status}`)
    }
    return (await res.json()).content[0].text
  }

  if (provider === 'openai') {
    const body = {
      model: resolvedModel,
      max_tokens: 8192,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userContent },
      ],
    }
    if (temperature !== undefined) body.temperature = temperature
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `OpenAI error ${res.status}`)
    }
    return (await res.json()).choices[0].message.content
  }

  if (provider === 'gemini') {
    const generationConfig = { maxOutputTokens: 8192 }
    if (temperature !== undefined) generationConfig.temperature = temperature
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${resolvedModel}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userContent }] }],
          generationConfig,
        }),
      }
    )
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `Gemini error ${res.status}`)
    }
    const data = await res.json()
    return data.candidates[0].content.parts[0].text
  }

  throw new Error(`Unknown provider: ${provider}`)
}

function resumeSnapshot(vault) {
  return JSON.stringify(vault, null, 2)
}

// Robust JSON extractor: strips code fences, then uses bracket-counting to find
// the outermost { } even when the AI adds preamble or trailing text.
function extractJSON(raw) {
  // Strip markdown code fences (```json ... ``` or ``` ... ```)
  const stripped = raw.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '').trim()

  // Find the first '{' and bracket-count to the matching '}'
  const start = stripped.indexOf('{')
  if (start === -1) throw new Error('No JSON object found in response')

  let depth = 0
  let inString = false
  let escape = false
  let end = -1

  for (let i = start; i < stripped.length; i++) {
    const ch = stripped[i]
    if (escape) { escape = false; continue }
    if (ch === '\\' && inString) { escape = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) { end = i; break }
    }
  }

  if (end === -1) throw new Error('Unterminated JSON in response')
  return JSON.parse(stripped.slice(start, end + 1))
}

// Step 1: Analyze JD
async function step1AnalyzeJD(provider, apiKey, model, jd, language) {
  const system = `You are an expert technical recruiter. Analyze the job description and extract structured requirements.
Output ONLY valid JSON with this shape:
{
  "hardRequirements": ["..."],
  "softRequirements": ["..."],
  "keywords": ["..."],
  "priorities": ["most important skills/exp in order"],
  "role": "...",
  "seniority": "junior|mid|senior|lead"
}`
  const content = `Job Description:\n${jd}\n\nOutput language for labels: ${language === 'zh' ? 'Chinese' : 'English'}`
  const text = await callAI(provider, apiKey, content, system, model, 0.1)
  return extractJSON(text)
}

// Step 2: Select project + identify emphasis hints
async function step2MatchAtoms(provider, apiKey, model, jdAnalysis, vault, language) {
  const system = `You are a resume strategist. The candidate's full work history will always be included in the resume.
Your job is:
1. Select the best-matching projects from the candidate's project list. Select EXACTLY ${vault.maxProjects || 1} project(s) — no more, no less. Rank them by relevance to the JD.
2. For each experience, each bullet has an "id" and optionally "variants" (tech-specific rewrites, each with techTags).
   Select the most relevant bullets. Typically 4-6 per experience. Put the most JD-relevant first.
   For bullets WITH variants: pick the variant whose techTags best match the JD keywords (e.g. if JD mentions Java, pick the Java variant). Use variantId: null to use the default text.
   For bullets WITHOUT variants: use variantId: null.
3. Skills are stored as groups (category + skills list). Identify which individual skill names are most relevant to the JD.
4. Identify any gaps between JD requirements and the candidate's background.

NEVER fabricate any experience or skills.
Output ONLY valid JSON:
{
  "selectedProjects": [{ "id": "...", "relevanceNote": "why this project fits" }],
  "experienceEmphasis": [
    {
      "id": "experience id",
      "selectedBullets": [
        { "bulletId": "b1", "variantId": "v2_or_null" },
        { "bulletId": "b2", "variantId": null }
      ]
    }
  ],
  "prioritySkills": ["skill names most relevant to JD, in order"],
  "selectedEducation": [{ "id": "..." }],
  "selectedCertifications": [{ "id": "..." }],
  "gaps": [
    { "requirement": "what JD asks", "gap": "what candidate lacks", "severity": "critical|moderate|minor" }
  ]
}`
  const content = `JD Analysis:\n${JSON.stringify(jdAnalysis, null, 2)}\n\nCandidate Data:\n${resumeSnapshot(vault)}\n\nOutput language: ${language === 'zh' ? 'Chinese' : 'English'}`
  const text = await callAI(provider, apiKey, content, system, model, 0.1)
  return extractJSON(text)
}

// Step 3: Generate resume + cover letter
async function step3Generate(provider, apiKey, model, jdAnalysis, matchResult, vault, jobInfo, language, stylePreferences) {
  const langNote = language === 'zh' ? 'Write the entire output in Simplified Chinese.' : 'Write in English.'

  const sectionOrder = vault.sectionOrder || ['summary', 'skills', 'experience', 'projects', 'education', 'certifications']
  const sectionNames = {
    summary:        language === 'zh' ? '个人简介' : 'Summary',
    skills:         language === 'zh' ? '技能'     : 'Skills',
    experience:     language === 'zh' ? '工作经历' : 'Working Experiences',
    projects:       language === 'zh' ? '项目经历' : 'Projects',
    education:      language === 'zh' ? '教育背景' : 'Education',
    certifications: language === 'zh' ? '证书'     : 'Certifications',
  }
  const orderedSections = sectionOrder.map((id, i) => `${i + 1}. ${sectionNames[id]}`).join('\n')

  const stylePrefBlock = stylePreferences?.trim()
    ? `USER STYLE PREFERENCES (learned from past edits — apply these to BOTH the resume and the cover letter; treat as overrides to your default style, but never invent or break the structural rules below):
${stylePreferences.trim()}

`
    : ''

  // Merge stored layout options with defaults
  const lo = {
    experience: { ...DEFAULT_LAYOUT_OPTIONS.experience, ...(vault.layoutOptions?.experience ?? {}) },
    projects:   { ...DEFAULT_LAYOUT_OPTIONS.projects,   ...(vault.layoutOptions?.projects   ?? {}) },
    skills:     { ...DEFAULT_LAYOUT_OPTIONS.skills,     ...(vault.layoutOptions?.skills     ?? {}) },
  }

  // Dynamic format blocks for the FORMAT EXAMPLE
  const expEntry1 = lo.experience.headerLine === 'company-date'
    ? `### Tech Company Pty Ltd | Oct.2023 – Present\nSoftware Engineer\n${lo.experience.showTech ? 'Technologies: Java, SpringBoot, TypeScript, React, MySQL, Docker, AWS\n' : ''}- Built and deployed scalable REST APIs handling 10k+ requests/day\n- Containerized applications with Docker and deployed on AWS EC2`
    : `### Software Engineer | Oct.2023 – Present\nTech Company Pty Ltd\n${lo.experience.showTech ? 'Technologies: Java, SpringBoot, TypeScript, React, MySQL, Docker, AWS\n' : ''}- Built and deployed scalable REST APIs handling 10k+ requests/day\n- Containerized applications with Docker and deployed on AWS EC2`

  const expEntry2 = lo.experience.headerLine === 'company-date'
    ? `### Another Company | Jan.2022 – Sep.2023\nJunior Developer\n${lo.experience.showTech ? 'Technologies: Python, Django, PostgreSQL\n' : ''}- Developed backend services for internal reporting tools`
    : `### Junior Developer | Jan.2022 – Sep.2023\nAnother Company\n${lo.experience.showTech ? 'Technologies: Python, Django, PostgreSQL\n' : ''}- Developed backend services for internal reporting tools`

  const projEntry = `### Analytics Dashboard\n${lo.projects.showTech ? 'Technologies: React, Node.js, PostgreSQL, Docker\n' : ''}- Designed and built a real-time analytics dashboard for retail clients\n- Integrated multiple data sources via REST APIs`

  const skillsExample = lo.skills.showCategory
    ? `Programming Languages: Python, TypeScript, Java\nFrameworks: React, Node.js, Django\nCloud & DevOps: AWS, Docker, GitHub Actions`
    : `Python, TypeScript, Java, React, Node.js, Django, AWS, Docker, GitHub Actions`

  // Dynamic format rules derived from layout options
  const expHeaderRule = lo.experience.headerLine === 'company-date'
    ? 'Experience entries: ### [Company Name] | [Date] on line 1, then [Job Title] on line 2 (plain text, no bold).'
    : 'Experience entries: ### [Job Title] | [Date] on line 1, then [Company Name] on line 2 (plain text, no bold).'
  const expTechRule = lo.experience.showTech
    ? 'Technologies line: show after company/title line. Plain text, no italics. List JD-emphasised technologies first.'
    : 'Technologies line: OMIT entirely — do NOT output a Technologies line for any experience entry.'
  const projTechRule = lo.projects.showTech
    ? 'Project Technologies line: show after project heading. Plain text, no italics.'
    : 'Project Technologies line: OMIT entirely — do NOT output a Technologies line for any project entry.'
  const skillsRule = lo.skills.showCategory
    ? 'Skills: one category per line as a plain paragraph. Format exactly: Category: skill1, skill2. NO bold, NO dashes, NO bullets. List JD-prioritised skills first within each group. Keep every skill — do not add or remove any.'
    : 'Skills: output ALL skills as a SINGLE comma-separated paragraph. NO category labels, NO bold, NO dashes, NO bullets. List JD-prioritised skills first, then the rest. Keep every skill — do not add or remove any.'

  const system = `${stylePrefBlock}You are a professional resume writer. Produce a tailored resume in markdown following the EXACT format shown in the FORMAT EXAMPLE below. Do not deviate from this structure.

SECTION ORDER — output in EXACTLY this order:
- Header (always first)
${orderedSections}
- Omit any section entirely (including its heading) if it has no data.

FORMAT EXAMPLE (follow this structure precisely for every section):

# Jane Smith
jane@email.com | 0400000000 | LinkedIn | GitHub

## Summary
One to three sentences tailored to the role.

## Skills
${skillsExample}

## Working Experiences

${expEntry1}

${expEntry2}

## Projects

${projEntry}

## Education

### University of Melbourne | 2022 – 2024
Master of Information Technology

### University of XYZ | 2018 – 2022
Bachelor of Computer Science

## Certifications
AWS Solutions Architect – Amazon, Jun.2023

---

FORMAT RULES (all mandatory):
- ${expHeaderRule}
- ${expTechRule}
- ${projTechRule}
- ${skillsRule}
- Experience dates: abbreviated month + year, no space before year (e.g. Oct.2023, Jan.2022). Use "Present" for current roles. If only a year is available, use the year alone.
- Projects: NO dates, NO role line. Just project name as ### heading, then (optionally) Technologies line, then bullets.
- Education dates: year range only (e.g. 2022 – 2024).
- Education degree: plain text on its own line — NO bold.
- Certifications: plain text, one per line. Omit section entirely if no certifications.
- Blank line before each new experience/project/education entry.
- You may lightly rephrase a bullet to better match a JD keyword, but only if the original content supports it — never invent metrics or outcomes.
- Summary: micro-adjust the candidate's base summary to incorporate top JD keywords. Keep the same length and tone. If no base summary, write one from the candidate's experience.

Do NOT invent experience, qualifications, or metrics not present in the candidate data.
${langNote}

Cover letter: write in plain paragraphs only — NO markdown, NO bullets, NO bold/italic, NO headers. Separate paragraphs with a blank line.

Output your response using EXACTLY these delimiters and nothing else — no JSON, no code fences, no extra text:

===RESUME===
<full resume in markdown here>
===COVER===
<cover letter in plain text here>
===END===`

  const selectedProjects = (matchResult.selectedProjects || [])
    .map(sel => vault.projects.find(p => p.id === sel.id))
    .filter(Boolean)

  const selectedEdu = (matchResult.selectedEducation || [])
    .map(sel => vault.education.find(e => e.id === sel.id))
    .filter(Boolean)

  const selectedCerts = (matchResult.selectedCertifications || [])
    .map(sel => vault.certifications.find(c => c.id === sel.id))
    .filter(Boolean)

  // Build experience content: resolve variant texts, only include selected bullets
  const experiencesForPrompt = vault.experiences.map(exp => {
    const emphasis = (matchResult.experienceEmphasis || []).find(e => e.id === exp.id)
    let descriptionText = ''

    if (exp.bullets && exp.bullets.length > 0) {
      const selected = emphasis?.selectedBullets
      const bulletsToUse = selected?.length > 0
        ? selected.map(sel => {
            const bullet = exp.bullets.find(b => b.id === sel.bulletId)
            if (!bullet) return null
            // Resolve variant text if a variantId is specified
            const text = sel.variantId
              ? (bullet.variants?.find(v => v.id === sel.variantId)?.text || bullet.text)
              : bullet.text
            return { text }
          }).filter(Boolean)
        : exp.bullets.map(b => ({ text: b.text }))

      descriptionText = bulletsToUse.map(b => `- ${b.text}`).join('\n')
    } else {
      descriptionText = exp.description || ''
    }

    return { ...exp, descriptionFormatted: descriptionText, bullets: undefined, description: undefined, variants: undefined }
  })

  const content = `Target Role: ${jobInfo.role} at ${jobInfo.company}

JD Analysis:
${JSON.stringify(jdAnalysis, null, 2)}

Candidate Basics:
${JSON.stringify(vault.basics, null, 2)}

Candidate Base Summary (micro-adjust this for the JD):
${vault.summary || '(none provided — write from experience)'}

All Work Experiences with selected bullets (include ALL experiences, use the provided bullets as-is):
${JSON.stringify(experiencesForPrompt, null, 2)}

All Skill Groups (output format must be "Category: skill1, skill2, skill3" per group.
Keep all groups and all skills. Within each group, list prioritySkills first, then the rest):
${JSON.stringify(vault.skillGroups, null, 2)}
Priority Skills (list these first within their groups): ${JSON.stringify(matchResult.prioritySkills || [], null, 2)}

Selected Projects (include ONLY these, in the order given):
${JSON.stringify(selectedProjects, null, 2)}

Education:
${JSON.stringify(selectedEdu, null, 2)}

Certifications:
${JSON.stringify(selectedCerts, null, 2)}`

  const text = await callAI(provider, apiKey, content, system, model, 0.3)

  // Extract using delimiters — avoids all JSON string-escaping issues with multi-line markdown
  const resumeMatch = text.match(/===RESUME===\s*([\s\S]*?)\s*===COVER===/)
  const coverMatch  = text.match(/===COVER===\s*([\s\S]*?)\s*===END===/)

  if (!resumeMatch && !coverMatch) throw new Error('Step 3: missing output delimiters')

  let resume      = (resumeMatch?.[1]  ?? '').trim()
  let coverLetter = (coverMatch?.[1] ?? '').trim()

  // Strip any markdown bold/italic the AI may have added to the cover letter
  coverLetter = coverLetter
    .replace(/\*\*\*(.+?)\*\*\*/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/_(.+?)_/g, '$1')

  return { resume, coverLetter }
}

// Step 4: Gap analysis
async function step4GapAnalysis(provider, apiKey, model, gaps, vault, language) {
  if (!gaps || gaps.length === 0) return { suggestions: [] }

  const langNote = language === 'zh' ? 'Respond in Simplified Chinese.' : 'Respond in English.'
  const system = `You are a career coach. For each identified gap, provide ONE specific, actionable suggestion.
Reference the candidate's actual data where possible (e.g. "your Project X mentions deployment — add which AWS services you used").
Never give vague advice like "learn more about X". Be concrete.
${langNote}

Output ONLY valid JSON:
{
  "suggestions": [
    {
      "requirement": "what JD needs",
      "gap": "what's missing",
      "severity": "critical|moderate|minor",
      "action": "specific concrete suggestion"
    }
  ]
}`
  const content = `Identified Gaps:\n${JSON.stringify(gaps, null, 2)}\n\nCandidate Data:\n${resumeSnapshot(vault)}`
  const text = await callAI(provider, apiKey, content, system, model, 0.1)
  return extractJSON(text)
}

// Parse pasted experience text into structured fields
export async function parseExperienceText(provider, apiKey, model, text) {
  const system = `You are a resume parser. Extract structured data from the provided experience text.
Output ONLY valid JSON — no markdown, no explanation:
{
  "company":   "company name",
  "title":     "job title",
  "startDate": "YYYY-MM or YYYY (empty string if not found)",
  "endDate":   "YYYY-MM or YYYY or Present (empty string if not found)",
  "location":  "city/country (empty string if not found)",
  "tech":      ["array", "of", "technologies mentioned"],
  "bullets": [
    { "id": "b1", "text": "bullet text", "type": "general|frontend|backend|cloud|leadership|testing|agile|ai" },
    ...
  ]
}
Classify each bullet by its primary focus. Use "general" for catch-all or client-facing bullets.
If a field cannot be determined, use an empty string (or empty array).`
  const raw = await callAI(provider, apiKey, `Parse this experience:\n\n${text}`, system, model, 0.1)
  return extractJSON(raw)
}

// Parse pasted project text into structured fields
export async function parseProjectText(provider, apiKey, model, text) {
  const system = `You are a resume parser. Extract structured data from the provided project text.
Output ONLY valid JSON — no markdown, no explanation:
{
  "name":      "project name",
  "role":      "your role (empty string if not found)",
  "tech":      ["array", "of", "technologies"],
  "startDate": "YYYY-MM or YYYY (empty string if not found)",
  "endDate":   "YYYY-MM or YYYY or Present (empty string if not found)",
  "link":      "URL if present, otherwise empty string",
  "bullets":   ["each bullet point as a separate string", "do not include - prefix", ...]
}
Each distinct sentence or bullet point in the description must be a separate element in the bullets array.
If a field cannot be determined, use an empty string (or empty array).`
  const raw = await callAI(provider, apiKey, `Parse this project:\n\n${text}`, system, model, 0.1)
  const result = extractJSON(raw)

  // Fallback: model returned description string instead of bullets array
  if (!result.bullets?.length && result.description) {
    result.bullets = splitIntoBullets(result.description)
    delete result.description
  }

  return result
}

// Split a paragraph into individual bullet strings by sentence boundaries
function splitIntoBullets(text) {
  if (!text) return []
  // If already has newlines, split on those
  if (text.includes('\n')) {
    return text.split('\n').map(l => l.replace(/^[-•]\s*/, '').trim()).filter(Boolean)
  }
  // Otherwise split on '. ' followed by a capital letter
  return text
    .split(/\.\s+(?=[A-Z])/)
    .map(s => s.trim().replace(/\.$/, ''))
    .filter(Boolean)
}

// Parse pasted skills text into skill groups
export async function parseSkillsText(provider, apiKey, model, text) {
  const system = `You are a resume parser. Extract skill categories and their skills from the provided text.
Output ONLY valid JSON — no markdown, no explanation:
{
  "skillGroups": [
    { "category": "Category Name", "skills": ["skill1", "skill2", "skill3"] },
    ...
  ]
}
Preserve the original category names exactly as written. Each skill should be a clean individual item.
If a line has format "Category: skill1, skill2", parse accordingly.`
  const raw = await callAI(provider, apiKey, `Parse these skills:\n\n${text}`, system, model, 0.1)
  return extractJSON(raw)
}

// Parse a full resume text into all vault sections at once
export async function parseFullResume(provider, apiKey, model, text) {
  const system = `You are a resume parser. Extract all sections from the provided resume.
Output ONLY valid JSON — no markdown, no explanation:
{
  "basics": {
    "name": "", "email": "", "phone": "", "location": "",
    "linkedin": "", "github": "", "website": ""
  },
  "summary": "professional summary paragraph or empty string",
  "experiences": [
    {
      "company": "", "title": "", "startDate": "YYYY-MM or YYYY", "endDate": "YYYY-MM or YYYY or Present",
      "location": "", "tech": ["tech1", "tech2"],
      "bullets": [{ "id": "b1", "text": "bullet text", "variants": [] }]
    }
  ],
  "projects": [
    {
      "name": "", "role": "", "tech": ["tech1"],
      "startDate": "YYYY-MM or YYYY", "endDate": "YYYY-MM or YYYY or Present",
      "link": "", "bullets": ["bullet text as plain string"]
    }
  ],
  "skillGroups": [
    { "category": "Category Name", "skills": ["skill1", "skill2"] }
  ],
  "education": [
    { "school": "", "degree": "", "major": "", "startDate": "YYYY-MM or YYYY", "endDate": "YYYY-MM or YYYY", "gpa": "", "notes": "" }
  ],
  "certifications": [
    { "name": "", "issuer": "", "date": "YYYY-MM or YYYY" }
  ]
}
Rules:
- Experiences and projects must be in reverse chronological order (newest first)
- Each experience bullet must have id (e.g. "b1", "b2"), text, and variants: []
- Project bullets are plain strings, not objects
- Use empty string for missing fields, empty arrays for missing lists
- If no summary section exists, return empty string`
  const raw = await callAI(provider, apiKey, `Parse this resume:\n\n${text}`, system, model, 0.1)
  return extractJSON(raw)
}

// Update the user's persistent style profile by comparing AI's original output to the user's edited final version.
// Inputs may be markdown, HTML, or plain text — the AI is told to compare them as resume/cover letter content.
// Returns an updated profile string (≤ 500 words). Throws on failure (callers should catch and ignore).
export async function updateStylePreferences({
  provider, apiKey, model,
  currentProfile = '',
  originalResume = '', editedResume = '',
  originalCover = '',  editedCover = '',
}) {
  const system = `You are a resume style analyst. You maintain a compact written profile of one user's editing preferences, updated incrementally as they edit AI-generated resumes and cover letters.

You will receive:
1. The current profile (what's already known — may be empty).
2. The original AI draft (resume + cover letter).
3. The user's final edited version (resume + cover letter).

Compare original vs. edited. Identify what the user CHANGED and what that reveals about their preferences. Then output an UPDATED profile.

Categories of preferences to look for (only include what's actually evidenced):
- Word/phrase substitutions ("spearheaded" → "led")
- Tone (formal/casual, confident/humble, action-oriented vs. result-oriented)
- Structure (bullet length, bullet count per role, section ordering, summary length)
- Content choices (always include / always exclude certain things)
- Cover letter style (length, opening style, sign-off style)
- Formatting habits (bold usage, capitalization, punctuation)

Output rules — these are STRICT:
- Output ONLY the updated profile text. No JSON, no preamble, no markdown headers.
- Maximum 500 words. If you exceed, you must compress.
- Be concrete and actionable. Avoid vague items like "user prefers good wording".
- If the user made minimal/no changes, return the current profile essentially unchanged. Do NOT invent preferences.
- Merge similar items into one. Drop preferences that are now contradicted by new edits.
- If the input edits and the current profile conflict, prefer the new edits.
- Write in the same language as the user's edits (English or Chinese).`

  const content = `CURRENT PROFILE:
${currentProfile.trim() || '(none yet — this is the first round of learning)'}

ORIGINAL AI RESUME DRAFT:
${originalResume || '(empty)'}

USER-EDITED RESUME (final):
${editedResume || '(empty)'}

ORIGINAL AI COVER LETTER DRAFT:
${originalCover || '(empty)'}

USER-EDITED COVER LETTER (final):
${editedCover || '(empty)'}`

  const text = await callAI(provider, apiKey, content, system, model, 0.1)
  // Hard cap as a safety net (in case the AI ignores the 500-word limit)
  const trimmed = text.trim()
  const words = trimmed.split(/\s+/)
  return words.length > 600 ? words.slice(0, 600).join(' ') : trimmed
}

// Main pipeline — supports resuming from a cached step via `startFrom` and `cache`
export async function runPipeline({ provider, apiKey, model, jd, company, role, language, vault, onProgress, startFrom = 1, cache = {}, stylePreferences = '' }) {
  let jdAnalysis  = cache.jdAnalysis  || null
  let matchResult = cache.matchResult || null

  if (startFrom <= 1) {
    onProgress(1, 'Analyzing job description...')
    jdAnalysis = await step1AnalyzeJD(provider, apiKey, model, jd, language)
  } else {
    onProgress(1, 'Skipped (cached)')
  }

  if (startFrom <= 2) {
    onProgress(2, 'Selecting best-fit project and identifying emphasis...')
    matchResult = await step2MatchAtoms(provider, apiKey, model, jdAnalysis, vault, language)
  } else {
    onProgress(2, 'Skipped (cached)')
  }

  onProgress(3, 'Generating resume and cover letter...')
  const generated = await step3Generate(provider, apiKey, model, jdAnalysis, matchResult, vault, { company, role }, language, stylePreferences)

  onProgress(4, 'Generating gap analysis and suggestions...')
  const gapAnalysis = await step4GapAnalysis(provider, apiKey, model, matchResult.gaps, vault, language)

  onProgress(5, 'Done!')

  return {
    generatedResume: generated.resume || '',
    coverLetter:     generated.coverLetter || '',
    gaps:            gapAnalysis.suggestions || [],
    jdAnalysis,
    matchResult,
  }
}

export { PROVIDER_CONFIG }
