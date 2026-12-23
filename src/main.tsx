import { useLayoutEffect, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Header, Tree, Explore, units, type Panel, type Unit } from './Course'
import { Stage, useMedia } from './Stage'
import { DistributionControls } from './DistributionDiagram'
import { ReplyControls } from './ReplyDiagram'
import { TimingControls } from './TimingDiagram'
import { RequestControls } from './RequestDiagram'
import { FloorControls } from './SelectionDiagram'
import { Guide, Timeline, Controls, PositionPicker, StepReading } from './Guide'
import { Icon } from './Icons'
import { Answers, SectionRecall } from './Recall'
import { fresh } from '../fixtures/recall'
import {
  complete,
  metricValue,
  initial,
  parse,
  restore,
  respond,
  route,
  storageKey,
  previousKey,
  updateRecord,
  visit,
  type Progress,
} from './state'
import { lessons, isLesson, type LessonId } from './lessons'
import content from './generated/content.json'
import './styles.css'

function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          close()
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <div className="row">
          <h2 id="modal-heading">{title}</h2>
          <button aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function read() {
  try {
    return restore(localStorage.getItem(storageKey) ?? localStorage.getItem(previousKey))
  } catch {
    return initial
  }
}
function App() {
  const [p, setP] = useState(read)
  const [session, setSession] = useState(false)
  const [hash, setHash] = useState(() => {
    const start = document.documentElement.dataset.start
    return (
      location.hash ||
      (start && isLesson(start) ? p.records[start].last || route(start, 0) : p.last)
    )
  })
  const [panel, show] = useState<Panel | null>(null)
  const [confirm, setConfirm] = useState(false)
  const prevFocus = useRef<HTMLElement | null>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)') || p.reduced
  const scene = parse(hash)
  const current = scene || parse(p.last)!
  const { id, data, index, primary, variant } = current
  const { keys, lesson, labels, guide } = data
  const reading = id === 'L03' && ['mask', 'check'].includes(current.step.key)
  const checking = current.step.key === 'check'
  const transcriptStart =
    checking || reading || id === 'C01' || current.step.key === 'recover' ? index : 0
  const cue =
    'introductions' in data
      ? data.introductions[current.step.key]
      : data.introduction(current.step.key, variant.id)
  const progress = p.records[id]
  const unitIndex = units.findIndex((u) => u.id === id)
  const unit = units[unitIndex]
  const next = units[unitIndex + 1]
  const section = content.sections.find((s) => s.id === unit.section)!
  const update = (patch: Partial<Progress>) => setP((old) => ({ ...old, ...patch }))
  function close() {
    show(null)
    setConfirm(false)
  }
  // Restore focus with the dialog unmount, before another key can activate a different control.
  useLayoutEffect(() => {
    if (!panel) {
      prevFocus.current?.focus({ preventScroll: true })
      prevFocus.current = null
    }
  }, [panel])
  function display(next: Panel) {
    if (!panel) prevFocus.current = document.activeElement as HTMLElement
    show(next)
  }
  function navigate(target: LessonId, i: number, selection?: string) {
    if (i < 0 || i >= lessons[target].keys.length) return
    if (panel) close()
    location.hash = route(target, i, selection)
  }
  // Each reading exercise starts at its first word. Explicit deep links keep the selected word.
  function go(i: number, selection = id === 'L03' && i !== index ? undefined : variant.id) {
    if (panel === 'Transcript' && i === index) {
      const nextHash = route(id, i, selection)
      if (nextHash !== hash) history.pushState(null, '', nextHash)
      setHash(nextHash)
      return
    }
    navigate(id, i, selection)
  }
  // Keep the transcript and slider focused. A continuous drag gets one history entry.
  function changeFloor(value: number, replace: boolean) {
    const next = route(id, index, String(value))
    if (next === hash) return
    if (replace) history.replaceState(null, '', next)
    else history.pushState(null, '', next)
    setHash(next)
  }
  function open(unit: Unit) {
    if (isLesson(unit.id)) {
      if (panel) close()
      location.hash = p.records[unit.id].last || unit.route
    } else display(unit)
  }

  useEffect(() => {
    if (!location.hash) history.replaceState(null, '', hash)
    const sync = () => {
      setHash(location.hash)
      show(null)
      setConfirm(false)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.title = lesson.title + ' · AI Systems'
    setP((old) => visit(old, hash))
  }, [hash])
  useEffect(() => {
    if (window.innerWidth < 800) document.querySelector('main')?.scrollTo(0, 0)
  }, [id, index])
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(p))
    } catch {
      setSession(true)
    }
    document.documentElement.dataset.theme = p.dark ? 'dark' : 'light'
    document.documentElement.classList.toggle('large', p.large)
  }, [p])
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (
        panel ||
        e.altKey ||
        (e.target as HTMLElement).closest('input, textarea, select, dialog, [contenteditable]')
      )
        return
      if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === 'k') {
          e.preventDefault()
          display('Search')
        }
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        // A second key can arrive before the previous hashchange has rendered.
        const position = parse(location.hash) ?? current
        navigate(
          position.id,
          position.index + (e.key === 'ArrowRight' ? 1 : -1),
          position.id === 'L03' ? undefined : position.variant.id,
        )
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  const nav = { scene: current, go, show: display }
  const tree = <Tree show={display} open={open} p={p} active={id} />
  const missed = keys.findIndex((k) => !progress.viewed.includes(k))
  function panelBody(panel: Panel) {
    if (typeof panel === 'object' && 'kind' in panel) {
      const target = panel.id
      return (
        <>
          <h3>
            {target} · {lessons[target].lesson.title}
          </h3>
          <Answers
            key={target}
            problem={fresh[target]}
            seen={p.records[target].seen.fresh}
            respond={(answer) => setP((old) => respond(old, target, 'fresh', answer))}
          >
            <button className="link" onClick={() => display('Practice')}>
              Back to Practice <Icon name="arrow" />
            </button>
          </Answers>
        </>
      )
    }
    switch (panel) {
      case 'LLM recall':
        return <SectionRecall scores={p.recall} onScore={(recall) => update({ recall })} />
      case 'Course':
        return (
          <>
            {tree}
            <div className="mobileLinks">
              {(['Practice', 'Blueprints', 'Cheatsheets'] as const).map((item) => (
                <button key={item} onClick={() => display(item)}>
                  {item}
                </button>
              ))}
            </div>
          </>
        )
      case 'Preferences':
        return (
          <>
            <label>
              <input
                type="checkbox"
                checked={p.large}
                onChange={() => update({ large: !p.large })}
              />{' '}
              Larger reading text
            </label>
            <label>
              <input
                type="checkbox"
                checked={p.reduced}
                onChange={() => update({ reduced: !p.reduced })}
              />{' '}
              Reduce motion
            </label>
            <p>
              System reduced motion also applies. Arrow keys move between steps. Focus the diagram
              for R to replay or Space to pause.
            </p>
            <button className="raised" onClick={() => display('Progress')}>
              View progress
            </button>
          </>
        )
      case 'Progress':
      case 'Review':
        return (
          <>
            <h3>
              {id} · {complete(p, id) ? 'Complete' : 'In progress'}
            </h3>
            <p>
              {progress.viewed.length} of {keys.length} steps viewed · {progress.attempts} check
              attempts · {progress.assisted} with help
            </p>
            <p>
              {progress.correct
                ? 'Answered at least one problem correctly before seeing feedback.'
                : 'No independent correct answer yet.'}{' '}
              {progress.previousSuccess &&
                'An earlier answer was correct. Help history was unavailable. '}
              View every step and attempt a check to complete {id}.
            </p>
            {progress.seen.check && (
              <button
                className="item"
                onClick={() => display({ kind: 'fresh', id, title: 'Fresh problem' })}
              >
                {progress.seen.fresh ? 'Revisit the second problem' : 'Try a fresh problem'}{' '}
                <Icon name="arrow" />
              </button>
            )}
            {id === 'L07' && (
              <button className="item" onClick={() => display('LLM recall')}>
                LLM recall <Icon name="arrow" />
              </button>
            )}
            {progress.selfScore !== null && <p>Interview self-score · {progress.selfScore} / 3</p>}
            {missed >= 0 && (
              <button className="item" onClick={() => go(missed)}>
                Continue · {labels[missed]} <Icon name="arrow" />
              </button>
            )}
            {!progress.correct && (
              <button className="item" onClick={() => go(keys.indexOf('check'))}>
                Try the check <Icon name="arrow" />
              </button>
            )}
            {progress.attempts > 0 && !progress.correct && (
              <button className="item" onClick={() => go(keys.indexOf(guide.revisit))}>
                {guide.retry} <Icon name="arrow" />
              </button>
            )}
            <button className="item" onClick={() => display('Interview')}>
              Interview follow-up <Icon name="arrow" />
            </button>
            {'takeaway' in guide && progress.viewed.includes('context') && <p>{guide.takeaway}</p>}
            <p>{guide.bridge}</p>
            <button className="link" onClick={() => open(next)}>
              {next.id} · {next.title}
              {!isLesson(next.id) && ' (preview)'}
            </button>
            {confirm ? (
              <div>
                <p>
                  Clear all lessons’ viewed steps, attempts, scores and position on this device?
                </p>
                <button className="raised" onClick={() => setConfirm(false)}>
                  Cancel
                </button>{' '}
                <button
                  className="primary"
                  onClick={() => {
                    try {
                      localStorage.removeItem(previousKey)
                    } catch {
                      setSession(true)
                    }
                    setP({
                      ...visit(initial, initial.last),
                      dark: p.dark,
                      reduced: p.reduced,
                      large: p.large,
                    })
                    navigate('L01', 0)
                  }}
                >
                  Clear progress
                </button>
              </div>
            ) : (
              <button className="link" onClick={() => setConfirm(true)}>
                Reset progress
              </button>
            )}
          </>
        )
      case 'Transcript':
        return (
          <>
            <p>
              {id === 'L01' &&
                !checking &&
                variant.label + ' · Selected scenario for step 4 onward'}
              {id === 'L02' &&
                'Teaching example · ' + (index === 4 ? variant.label : 'Tokenizer A')}
              {id === 'L03' && 'Teaching example · Each word is one token.'}
              {id === 'L04' && 'Toy model · Each place name is one token.'}
              {id === 'L05' && 'Toy model · Simulated stream.'}
              {id === 'L06' && 'Simulated times from Send to visible text.'}
              {id === 'L07' && 'Simulated calendar questions, prices and timings.'}
              {id === 'C01' &&
                ('diagramTitle' in current.step
                  ? current.step.diagramTitle
                  : 'Simulated calendar request')}
            </p>
            {variant.steps.slice(transcriptStart, index + 1).map((s, i) => (
              <section key={s.key}>
                <h3>
                  {transcriptStart + i + 1}. {s.heading}
                </h3>
                {s.transcript}
                <p>{s.metrics.map((m) => m.name + ' ' + metricValue(m)).join(' · ')}</p>
              </section>
            ))}
            {id === 'L04' && <DistributionControls scene={current} go={go} />}
            {id === 'L05' && <ReplyControls scene={current} go={go} />}
            {id === 'L06' && <TimingControls scene={current} go={go} />}
            {id === 'L07' && current.step.key === 'choose' && (
              <FloorControls value={Number(variant.id)} onChange={changeFloor} />
            )}
            {id === 'C01' && <RequestControls scene={current} go={go} />}
            <StepReading scene={current} />
            {reading && (
              <>
                <h3>Select a word</h3>
                <PositionPicker scene={current} go={go} />
                {current.step.key === 'mask' && (
                  <details>
                    <summary>Show vector calculations</summary>
                    {current.step.events.map((event) => (
                      <p key={event.actor}>{event.payload}</p>
                    ))}
                  </details>
                )}
              </>
            )}
            {id === 'L01' && !checking && index >= 3 && (
              <button className="raised" onClick={() => go(index, primary ? 'off' : 'on')}>
                {primary ? 'Omit saved nickname' : 'Include saved nickname'}
              </button>
            )}
            {id === 'L02' && index === 4 && (
              <button className="raised" onClick={() => go(4, primary ? 'b' : 'a')}>
                Switch to tokenizer {primary ? 'B' : 'A'}
              </button>
            )}
          </>
        )
      case 'Lesson notes':
        return (
          <>
            <h3>{guide.notes.title}</h3>
            {guide.notes.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {unit.prerequisites.map((key) => (
              <button
                className="link"
                key={key}
                onClick={() => open(units.find((u) => u.id === key)!)}
              >
                {'relatedTopic' in guide.notes
                  ? guide.notes.relatedTopic
                  : 'Review prerequisite · ' + key}
              </button>
            ))}
            <h3>What this example assumes</h3>
            {lesson.assumptions.map((a) => (
              <p key={a}>{a}</p>
            ))}
            <h3>Further reading</h3>
            {lesson.sources.map((id, i) => (
              <a
                key={id}
                className="item"
                target="_blank"
                rel="noreferrer"
                href={content.refs[id as keyof typeof content.refs]}
              >
                {guide.notes.references[i]} ↗
              </a>
            ))}
          </>
        )
      case 'Interview': {
        const rehearsal = 'rehearsal' in guide ? guide.rehearsal : null
        const levels =
          'score' in guide
            ? [
                'Missing or incorrect mechanism.',
                'Names a solution only.',
                guide.score,
                'Also gives a trade-off, a failure test and an alternative.',
              ]
            : guide.rehearsal.levels
        const rubric = (
          <>
            <h3>Score your explanation</h3>
            {levels.map((level, i) => (
              <label key={level}>
                <input
                  type="radio"
                  name="score"
                  checked={progress.selfScore === i}
                  onChange={() => setP((old) => updateRecord(old, id, { selfScore: i }))}
                />{' '}
                {i} · {level}
              </label>
            ))}
            <small>This self-score is separate from the lesson check.</small>
          </>
        )
        return (
          <div className={rehearsal ? 'rehearsal' : undefined}>
            {rehearsal && <h3>Explain it aloud</h3>}
            <p>{lesson.interview.prompt}</p>
            {rehearsal && <h3>Now change the constraint</h3>}
            <p>
              {rehearsal?.constraint ??
                'Explain a failure, how you’d detect it and when you’d choose another approach.'}
            </p>
            <details>
              <summary>Show a worked answer{rehearsal && ' and scoring criteria'}</summary>
              <p>{lesson.interview.expected}</p>
              {rehearsal && (
                <>
                  <p>{rehearsal.answer}</p>
                  {rubric}
                </>
              )}
            </details>
            {!rehearsal && rubric}
          </div>
        )
      }
      default:
        return (
          <Explore
            active={id}
            quickCheck={(target) => navigate(target, lessons[target].keys.indexOf('check'))}
            panel={panel}
            open={open}
            show={display}
          />
        )
    }
  }
  return (
    <>
      <a
        className="skip"
        href="#lesson"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('lesson')?.focus()
        }}
      >
        Skip to lesson
      </a>
      <Header show={display} dark={p.dark} toggle={() => update({ dark: !p.dark })} />
      {session && (
        <div className="notice" role="alert">
          Storage unavailable. Progress lasts only for this session.
        </div>
      )}
      {!scene && (
        <div className="notice">
          Unknown lesson link. <a href={p.last}>Return to {id}</a>
        </div>
      )}
      <main>
        {tree}
        <article id="lesson" tabIndex={-1} className="sheet card">
          <div className="intro">
            <div className="crumb">
              {section.id}. {section.title} <span>/</span> Lesson {unit.order} of{' '}
              {section.records.length}
            </div>
            <div className="row">
              <h1>{lesson.title}</h1>
              <div className="tags">
                <b className="pill">
                  <Icon name="levels" size={14} />
                  Beginner
                </b>
                <b className="pill">
                  <Icon name="list" size={14} />
                  {keys.length} steps
                </b>
              </div>
            </div>
            <div>{cue ?? lesson.objective}</div>
          </div>
          <Stage
            scene={current}
            go={go}
            reduced={reduced}
            onText={() => display('Transcript')}
            onFloorChange={changeFloor}
          />
          <Timeline {...nav} viewed={progress.viewed} />
        </article>
        <Guide
          {...nav}
          key={id}
          viewed={progress.viewed}
          seen={progress.seen.check}
          triedFresh={progress.seen.fresh}
          respond={(answer) => setP((old) => respond(old, id, 'check', answer))}
        />
      </main>
      <div className="mobileControls">
        <Controls {...nav} />
      </div>
      {panel && (
        <Modal
          key={typeof panel === 'string' ? panel : panel.title}
          title={typeof panel === 'string' ? panel : panel.title}
          close={close}
        >
          {panelBody(panel)}
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
