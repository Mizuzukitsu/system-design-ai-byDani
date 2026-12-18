import { readFile, writeFile, mkdir } from 'node:fs/promises'

// Generate one runtime catalogue from the authored curriculum, never a second hand-maintained tree.
const curriculum = await readFile('CURRICULUM.md', 'utf8')
const sections = []
for (const block of curriculum.split(/^### /m).slice(1)) {
  const heading = block.split('\n')[0]
  const [, id, title] = heading.match(/^(\d+)\. (.+)$/)
  const records = []
  for (const match of block.matchAll(/\| \[([LCAREP]\d{2}) · (.*?)\]\((.*?)\) \| (.*?) \| (.*?) \|/g)) {
    const [, unit, name, source, prereqs, outcome] = match
    const text = await readFile(source, 'utf8')
    const sourceIds =
      text
        .match(/\*\*Technical references\*\*[^\n]*/)?.[0]
        .match(/\[([A-Z0-9]+)\]/g)
        ?.map((s) => s.slice(1, -1)) ?? []
    records.push({
      id: unit,
      title: name,
      section: id,
      order: records.length + 1,
      outcome,
      question: text.match(/## Check understanding\s+(.+)/)?.[1] ?? '',
      prerequisites: prereqs.match(/[LCARE]\d{2}/g) ?? [],
      sources: sourceIds,
      source,
      route: `#/learn/${unit}/${unit === 'L01' ? 'predict' : 'brief'}`,
      assessment: unit.startsWith('P') ? 'case' : 'check',
    })
  }
  sections.push({ id, title, records })
}
const all = sections.flatMap((s) => s.records)
if (sections.length !== 6 || all.length !== 48 || new Set(all.map((r) => r.id)).size !== 48)
  throw Error('Invalid curriculum catalogue')
const seen = new Set()
for (const record of all) {
  for (const prerequisite of record.prerequisites)
    if (!seen.has(prerequisite))
      throw Error(`Missing or forward prerequisite: ${record.id}/${prerequisite}`)
  seen.add(record.id)
}
const glossary = await readFile('GLOSSARY.md', 'utf8')
const terms = []
for (const [, term, definition, ids] of glossary.matchAll(
  /^\| (.*?) \| (.*?) \| ([LCAREP]\d\d.*?) \|$/gm,
)) {
  const links = ids.match(/[LCAREP]\d\d/g)
  if (!links.every((id) => seen.has(id))) throw Error('Unknown glossary unit ' + ids)
  terms.push({ term, definition, links })
}
const sources = await readFile('SOURCES.md', 'utf8')
const refs = Object.fromEntries(
  [...sources.matchAll(/^### (\w+)\n\n\[.*?\]\((https:\/\/[^)]+)\)/gm)].map(([, id, url]) => [id, url]),
)
for (const unit of all) {
  if (unit.sources.some((id) => !refs[id])) throw Error('Invalid reference in ' + unit.id)
}
const study = await readFile('AI-Systems-Lesson-Study.html', 'utf8')
const font = study.match(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)/)?.[1]
const license = study.match(/\/\*(Copyright[\s\S]*?)\*\//)?.[1]
if (!font || !license) throw Error('Missing local licensed font')
await mkdir('src/generated/assets', { recursive: true })
await writeFile('src/generated/assets/mono.woff2', Buffer.from(font, 'base64'))
await writeFile('src/generated/assets/OFL.txt', license)
await writeFile('src/generated/content.json', JSON.stringify({ sections, terms, refs }))
console.log(
  all.length,
  'units,',
  terms.length,
  'terms, checked prerequisites and extracted licensed font',
)
