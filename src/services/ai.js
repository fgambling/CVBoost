// Multi-provider AI pipeline (Anthropic, OpenAI, Gemini)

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

async function callAI(provider, apiKey, userContent, systemPrompt, model) {
  const cfg = PROVIDER_CONFIG[provider]
  const resolvedModel = model || cfg?.defaultModel

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: resolvedModel,
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{ role: 'user', content: userContent }],
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `Anthropic error ${res.status}`)
    }
    return (await res.json()).content[0].text
  }

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: resolvedModel,
        max_tokens: 8192,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userContent },
        ],
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error?.message || `OpenAI error ${res.status}`)
    }
    return (await res.json()).choices[0].message.content
  }

  if (provider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${resolvedModel}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userContent }] }],
          generationConfig: { maxOutputTokens: 8192 },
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
  const text = await callAI(provider, apiKey, content, system, model)
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Step 1: failed to parse JD analysis JSON')
  return JSON.parse(match[0])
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
  const text = await callAI(provider, apiKey, content, system, model)
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Step 2: failed to parse match JSON')
  return JSON.parse(match[0])
}

// Step 3: Generate resume + cover letter
async function step3Generate(provider, apiKey, model, jdAnalysis, matchResult, vault, jobInfo, language) {
  const langNote = language === 'zh' ? 'Write the entire output in Simplified Chinese.' : 'Write in English.'

  const sectionOrder = vault.sectionOrder || ['summary', 'skills', 'experience', 'projects', 'education', 'certifications']
  const sectionNames = {
    summary:        language === 'zh' ? '个人简介' : 'Summary',
    skills:         language === 'zh' ? '技能'     : 'Skills',
    experience:     language === 'zh' ? '工作经历' : 'Work Experience',
    projects:       language === 'zh' ? '项目经历' : 'Projects',
    education:      language === 'zh' ? '教育背景' : 'Education',
    certifications: language === 'zh' ? '证书'     : 'Certifications',
  }
  const orderedSections = sectionOrder.map((id, i) => `${i + 1}. ${sectionNames[id]}`).join('\n')

  const system = `You are a professional resume writer. Your task is to produce a tailored resume while strictly following these rules:

STRUCTURE — output sections in EXACTLY this order (do not change):
- Header: name + contact info (always first, not numbered below)
${orderedSections}

Notes on each section:
- experience section: ALL experiences, in reverse chronological order
- projects section: include ONLY the provided selected projects, in the order given
- IMPORTANT: if a section has no data (empty array, no content), omit that section entirely — do NOT output the section heading

TAILORING RULES:
1. Summary: start from the candidate's base summary provided below. Micro-adjust wording to naturally incorporate the top JD keywords. Keep the same length and tone. Do not invent new claims. If no base summary is provided, write one from the candidate's experience.

2. Skills: output each skill group as a SEPARATE PARAGRAPH (blank line between groups). Format: **Category Name:** skill1, skill2, skill3. Keep every group and every skill. Within each group, list prioritySkills first, then the rest. Do not add or remove any skills. Do not use bullet points or dashes.

3. Work Experience: include ALL experiences in reverse chronological order. Format each entry EXACTLY as follows (blank line before each new entry):
### [Job Title] | [Mon. YYYY] – [Mon. YYYY or Present]
**[Company Name · Location]** (omit location part if location is empty)
Technologies: tech1, tech2, tech3 (omit this line entirely if the tech list is empty; list JD-emphasized technologies first within the provided tech list)
- bullet 1
- bullet 2
Date format rule: use 3-letter abbreviated month + period + 4-digit year (e.g. Jan. 2022, Mar. 2023). Use "Present" for ongoing roles. If only a year is available (no month), use the year alone.
You may lightly rephrase a bullet to better match a JD keyword, but only if the original content supports it — never invent metrics or outcomes.

4. Projects: include only the provided selected projects in order. Format each entry as:
### [Project Name] | [Mon. YYYY] – [Mon. YYYY or Present] (omit dates if unavailable)
**[Role]** (omit if empty)
Technologies: tech1, tech2 (omit if empty; output the project's tech list EXACTLY as provided in the data — do not reorder or modify it)
- bullet 1

5. Education: format each entry as:
### [School Name] | [Start Year] – [End Year]
**[Degree, Major]**
Include GPA or notes on the next line only if non-empty.

6. Certifications: only include if certifications data is non-empty. If empty, skip the section entirely. Format: **[Name]** — [Issuer], [Mon. YYYY].

Do NOT invent experience, qualifications, or metrics not present in the candidate data.
${langNote}

Cover letter rules: write in plain paragraphs only — NO markdown, NO bullet points, NO bold/italic markers, NO headers. Use line breaks between paragraphs.

Output ONLY valid JSON:
{
  "resume": "full resume in markdown format",
  "coverLetter": "cover letter as plain text paragraphs separated by \\n\\n"
}`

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

  const text = await callAI(provider, apiKey, content, system, model)
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Step 3: failed to parse generation JSON')
  const result = JSON.parse(match[0])
  // Strip any markdown bold/italic markers the AI may have added to the cover letter
  if (result.coverLetter) {
    result.coverLetter = result.coverLetter
      .replace(/\*\*\*(.+?)\*\*\*/g, '$1')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/\*(.+?)\*/g, '$1')
      .replace(/__(.+?)__/g, '$1')
      .replace(/_(.+?)_/g, '$1')
  }
  return result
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
  const text = await callAI(provider, apiKey, content, system, model)
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Step 4: failed to parse gap analysis JSON')
  return JSON.parse(match[0])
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
  const raw = await callAI(provider, apiKey, `Parse this experience:\n\n${text}`, system, model)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('parse failed')
  return JSON.parse(match[0])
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
  const raw = await callAI(provider, apiKey, `Parse this project:\n\n${text}`, system, model)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('parse failed')
  const result = JSON.parse(match[0])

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
  const raw = await callAI(provider, apiKey, `Parse these skills:\n\n${text}`, system, model)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('parse failed')
  return JSON.parse(match[0])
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
  const raw = await callAI(provider, apiKey, `Parse this resume:\n\n${text}`, system, model)
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('parse failed')
  return JSON.parse(match[0])
}

// Main pipeline — supports resuming from a cached step via `startFrom` and `cache`
export async function runPipeline({ provider, apiKey, model, jd, company, role, language, vault, onProgress, startFrom = 1, cache = {} }) {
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
  const generated = await step3Generate(provider, apiKey, model, jdAnalysis, matchResult, vault, { company, role }, language)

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
