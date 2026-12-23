import { useState } from 'react'
import { Folder, Icon, Mark } from './Icons'
import content from './generated/content.json'
import { isLesson, type LessonId } from './lessons'
import { complete, type Progress } from './state'

export const units = content.sections.flatMap((s) => s.records)
export type Unit = (typeof units)[number]
export type Panel =
  | 'Course'
  | 'Practice'
  | 'LLM recall'
  | { kind: 'fresh'; id: LessonId; title: 'Fresh problem' }
  | 'Blueprints'
  | 'Cheatsheets'
  | 'Search'
  | 'Preferences'
  | 'Progress'
  | 'Transcript'
  | 'Lesson notes'
  | 'Interview'
  | 'Review'
  | Unit
export type Show = (panel: Panel) => void
const tabs = [
  ['Learn', 'book'],
  ['Practice', 'target'],
  ['Blueprints', 'grid'],
  ['Cheatsheets', 'pages'],
] as const

export function Header({ show, dark, toggle }: { show: Show; dark: boolean; toggle: () => void }) {
  return (
    <header>
      <button className="browse" aria-label="Course" onClick={() => show('Course')}>
        <Icon name="menu" size={20} />
      </button>
      <a className="brand" href={units[0].route}>
        <Mark />
        AI Systems
      </a>
      <nav aria-label="Main">
        {tabs.map(([name, icon]) =>
          name === 'Learn' ? (
            <a
              key={name}
              className="primary"
              href={location.hash || units[0].route}
              aria-current="page"
            >
              <Icon name={icon} />
              {name}
            </a>
          ) : (
            <button key={name} onClick={() => show(name)}>
              <Icon name={icon} />
              {name}
            </button>
          ),
        )}
      </nav>
      <div className="utilities">
        <button onClick={() => show('Search')} className="search" aria-label="Search">
          <Icon name="search" />
          <span>Search lessons…</span>
          <kbd>⌘K</kbd>
        </button>
        <button aria-label="Preferences" title="Preferences" onClick={() => show('Preferences')}>
          <Icon name="settings" />
        </button>
        <button aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={toggle}>
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  )
}
const colors = ['#e1b46c', '#4da96b', '#9875d9', '#ec904d', '#548ed2', '#37a69e']
export function Tree({
  show,
  open,
  p,
  active,
}: {
  show: Show
  open: (u: Unit) => void
  p: Progress
  active: LessonId
}) {
  const finished = units.filter((u) => isLesson(u.id) && complete(p, u.id))
  return (
    <aside className="tree" aria-label="Course navigation">
      <div className="row">
        <strong>
          <Folder color="currentColor" />
          Course
        </strong>
        <small>{units.length} units</small>
      </div>
      <div className="folders">
        {content.sections.map(({ id, title, records }, i) => (
          <details key={id} open={records.some((u) => u.id === active)}>
            <summary>
              <Icon name="right" size={13} />
              <Folder color={colors[i]} />
              <span>
                {id}. {title}
              </span>
              <small>
                {finished.filter((u) => u.section === id).length}/{records.length}
              </small>
            </summary>
            <div className="branches">
              {records.map((u) => (
                <button
                  key={u.id}
                  onClick={() => open(u)}
                  aria-current={u.id === active ? 'page' : undefined}
                >
                  <Icon name={finished.includes(u) ? 'check' : 'doc'} size={14} />
                  {u.title}
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
      <button className="card row progress" onClick={() => show('Progress')}>
        <span>Progress</span>
        <strong>
          {finished.length} / {units.filter((u) => u.assessment === 'check').length}{' '}
          <Icon name="right" size={13} />
        </strong>
      </button>
    </aside>
  )
}
const aliases: Record<string, string> = {
  L03: 'river bank savings bank loan bank causal mask self-attention attention head positional encoding',
  L04: 'next token logits softmax probability distribution sampling greedy decoding temperature cumulative draw',
  L05: 'autoregressive decoding end of sequence EOS stop token output limit streaming chunks interrupted connection disconnect unknown status recovery lookup retry cancelled',
  C01: 'tool definition input schema evidence conversation history context window next token tool result request inspector time zone timezone credential secret vault chat template context engineering token count what the model sees system prompt user message role',
  C07: 'context window',
  L06: 'ttft time to first token latency prefill decoding key-value cache inter-token delay tokens per second',
  L07: 'model selection cost per success cost per correct answer success rate quality threshold latency budget p95 routing escalation',
  A08: 'idempotency',
  A03: 'mcp',
  R01: 'rag retrieval augmented generation',
}
export function Explore({
  panel,
  show,
  open,
  active,
  quickCheck,
}: {
  active: LessonId
  quickCheck: (id: LessonId) => void
  panel: Panel
  show: Show
  open: (u: Unit) => void
}) {
  const [query, set] = useState('')
  const q = query.trim().toLowerCase()
  if (typeof panel === 'object' && !('kind' in panel))
    return (
      <>
        <p>{panel.id} · Course preview</p>
        <p>{panel.outcome}</p>
        <p>
          {panel.assessment === 'case'
            ? 'The interview and worked design'
            : 'The interactive lesson'}{' '}
          will be available in a later build.
        </p>
        <button className="primary" onClick={() => open(units.find((u) => u.id === active)!)}>
          Back to {active}
        </button>
      </>
    )
  if (panel === 'Practice' || panel === 'Blueprints')
    return (
      <>
        {panel === 'Practice' && (
          <>
            <button className="item" onClick={() => show('LLM recall')}>
              LLM recall <Icon name="arrow" />
            </button>
            <p>Explain a slow support reply. Return later for a different cause.</p>
            {units.map(
              ({ id }) =>
                isLesson(id) && (
                  <div key={id} className="practiceRow">
                    <button className="item" onClick={() => quickCheck(id)}>
                      {id} · Quick check <Icon name="arrow" />
                    </button>
                    <button
                      className="item"
                      onClick={() => show({ kind: 'fresh', id, title: 'Fresh problem' })}
                    >
                      {id} · Fresh problem <Icon name="arrow" />
                    </button>
                  </div>
                ),
            )}
          </>
        )}
        <h3>{panel === 'Practice' ? 'Mock interviews' : 'Worked designs'} · Preview</h3>
        {units
          .filter((u) => u.assessment === 'case')
          .map((u) => (
            <button className="item" key={u.id} onClick={() => show(u)}>
              {u.id} · {u.title}
              <Icon name="arrow" />
            </button>
          ))}
      </>
    )
  const glossary = panel === 'Cheatsheets'
  const matches = content.terms.filter((t) =>
    (t.term + ' ' + t.definition).toLowerCase().includes(q),
  )
  const results = units.filter(
    (u) =>
      [u.id, u.title, u.question, u.outcome, aliases[u.id], content.sections[+u.section - 1].title]
        .join(' ')
        .toLowerCase()
        .includes(q) || matches.some((t) => t.links.includes(u.id)),
  )
  return (
    <>
      <input
        autoFocus
        type="search"
        value={query}
        onChange={(e) => set(e.target.value)}
        aria-label="Search lessons and concepts"
        placeholder={glossary ? 'Look up a term…' : 'Search lessons and concepts…'}
      />
      {glossary
        ? matches.map((t) => (
            <div key={t.term}>
              <h3>{t.term}</h3>
              {t.definition}{' '}
              {units
                .filter((u) => t.links.includes(u.id))
                .map((u) => (
                  <button key={u.id} className="link" onClick={() => open(u)}>
                    {u.id}
                  </button>
                ))}
            </div>
          ))
        : results.map((u) => (
            <button className="item" key={u.id} onClick={() => open(u)}>
              {u.id} · {u.title}
              <small>{isLesson(u.id) ? 'Learn' : 'Preview'}</small>
            </button>
          ))}
      {!(glossary ? matches : results).length && (
        <p>No matches. Try “training” or “context window”.</p>
      )}
    </>
  )
}
