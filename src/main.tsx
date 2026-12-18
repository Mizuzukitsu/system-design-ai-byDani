import { useLayoutEffect, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Header, Tree, Explore, units, type Panel, type Unit } from './Course'
import { Stage, useMedia } from './Stage'
import { Guide, Timeline, Controls } from './Guide'
import { Icon } from './Icons'
import { complete, initial, parse, restore, route, storageKey, visit, type Progress } from './state'
import { keys, labels, lesson } from '../fixtures/L01'
import content from './generated/content.json'
import './styles.css'

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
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
    return restore(localStorage.getItem(storageKey))
  } catch {
    return initial
  }
}
function App() {
  const [p, setP] = useState(read)
  const [session, setSession] = useState(false)
  const [hash, setHash] = useState(() => location.hash || p.last)
  const [panel, show] = useState<Panel | null>(null)
  const [confirm, setConfirm] = useState(false)
  const prevFocus = useRef<HTMLElement | null>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)') || p.reduced
  const scene = parse(hash)
  const { index, enabled, step, variant } = scene || parse(p.last)!
  const update = (patch: Partial<Progress>) => setP((old) => ({ ...old, ...patch }))
  function close() {
    show(null)
    setConfirm(false)
    const target = prevFocus.current
    requestAnimationFrame(() => target?.focus({ preventScroll: true }))
  }
  function display(next: Panel) {
    if (!panel) prevFocus.current = document.activeElement as HTMLElement
    show(next)
  }
  function go(i: number, on = enabled) {
    if (i < 0 || i >= keys.length) return
    if (panel) close()
    location.hash = route(i, on)
  }
  function open(unit: Unit) {
    if (unit.id === 'L01') {
      if (panel) close()
      location.hash = p.last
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
    setP((old) => visit(old, hash))
    if (window.innerWidth < 800) document.querySelector('main')?.scrollTo(0, 0)
  }, [hash])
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
        go(index + (e.key === 'ArrowRight' ? 1 : -1))
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  const nav = { index, go, show: display }
  const tree = <Tree show={display} open={open} p={p} />
  const missed = keys.findIndex((k) => !p.viewed.includes(k))
  function panelBody(panel: Panel) {
    switch (panel) {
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
              <input type="checkbox" checked={p.large} onChange={() => update({ large: !p.large })} />{' '}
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
              System reduced motion also applies. Arrow keys move between steps. Focus the diagram for R
              to replay or Space to pause.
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
            <h3>L01 · {complete(p) ? 'Complete' : 'In progress'}</h3>
            <p>
              {p.viewed.length} of {keys.length} steps viewed · {p.attempts} check attempts
            </p>
            <p>
              {p.correct
                ? 'Understanding demonstrated by a correct answer.'
                : 'Demonstrate understanding with a correct answer.'}{' '}
              View every step and attempt the check to complete L01.
            </p>
            {p.selfScore !== null && <p>Interview self-score · {p.selfScore} / 3</p>}
            {missed >= 0 && (
              <button className="item" onClick={() => go(missed)}>
                Continue · {labels[missed]} <Icon name="arrow" />
              </button>
            )}
            {!p.correct && (
              <button className="item" onClick={() => go(5)}>
                Try the check <Icon name="arrow" />
              </button>
            )}
            {p.attempts > 0 && !p.correct && (
              <button className="item" onClick={() => go(3)}>
                Review what changed in B <Icon name="arrow" />
              </button>
            )}
            <button className="item" onClick={() => display('Interview')}>
              Interview follow-up <Icon name="arrow" />
            </button>
            <p>Next in L02, see how the text in each message becomes numbers the model can process.</p>
            <button className="link" onClick={() => open(units[1])}>
              L02 · {units[1].title} (preview)
            </button>
            {confirm ? (
              <div>
                <p>Clear viewed steps, attempts and position on this device?</p>
                <button className="raised" onClick={() => setConfirm(false)}>
                  Cancel
                </button>{' '}
                <button
                  className="primary"
                  onClick={() => {
                    setP({
                      ...visit(initial, initial.last),
                      dark: p.dark,
                      reduced: p.reduced,
                      large: p.large,
                    })
                    go(0, true)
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
            <p>{variant.label} · Selected scenario for step 4 onward</p>
            {variant.steps.slice(0, index + 1).map((s, i) => (
              <section key={s.key}>
                <h3>
                  {i + 1}. {s.heading}
                </h3>
                {s.transcript}
                <p>{s.metrics.map((m) => m.name + ' ' + m.value).join(' · ')}</p>
              </section>
            ))}
            {index >= 3 && (
              <button className="raised" onClick={() => go(3, !enabled)}>
                Turn profile {enabled ? 'off' : 'on'}
              </button>
            )}
          </>
        )
      case 'Lesson notes':
        return (
          <>
            <h3>What is a large language model?</h3>
            <p>
              A large language model (LLM) is a function that uses learned numbers to predict pieces of
              text. During training, the system compares predictions with examples and adjusts those
              numbers to reduce errors. During inference, the model uses its current numbers to score
              possible next pieces.
            </p>
            <p>
              Imagine a training example that ends with “Good morning, Jo.” If the model gave “morning” a
              low score after “Good”, training can adjust weights to make that continuation more likely.
              A chat request in this lesson skips that update.
            </p>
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
                {i ? 'Hugging Face · Text generation' : 'Google · Large language models'} ↗
              </a>
            ))}
          </>
        )
      case 'Interview':
        return (
          <>
            <p>{lesson.interview.prompt}</p>
            <p>Explain a failure, how you’d detect it and when you’d choose another approach.</p>
            <details>
              <summary>Show a worked answer</summary>
              <p>{lesson.interview.expected}</p>
            </details>
            <h3>Score your explanation</h3>
            {[
              'Missing or incorrect mechanism.',
              'Names a solution only.',
              'Explains the choice and where the name enters B.',
              'Also gives a trade-off, a failure test and an alternative.',
            ].map((level, i) => (
              <label key={level}>
                <input
                  type="radio"
                  name="score"
                  checked={p.selfScore === i}
                  onChange={() => update({ selfScore: i })}
                />{' '}
                {i} · {level}
              </label>
            ))}
            <small>This self-score is separate from the lesson check.</small>
          </>
        )
      default:
        return <Explore quickCheck={() => go(5)} panel={panel} open={open} show={display} />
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
          Unknown lesson link. <a href={p.last}>Return to L01</a>
        </div>
      )}
      <main>
        {tree}
        <article id="lesson" tabIndex={-1} className="sheet card">
          <div className="intro">
            <div className="crumb">
              01. LLM <span>/</span> Lesson 1 of 7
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
            <div>{lesson.objective}</div>
          </div>
          <Stage step={step} index={index} reduced={reduced} onText={() => display('Transcript')} />
          <Timeline {...nav} viewed={p.viewed} />
        </article>
        <Guide
          {...nav}
          step={step}
          p={p}
          attempt={(correct) =>
            setP((old) => ({ ...old, attempts: old.attempts + 1, correct: old.correct || correct }))
          }
        />
      </main>
      <div className="mobileControls">
        <Controls {...nav} />
      </div>
      {panel && (
        <Modal title={typeof panel === 'string' ? panel : panel.title} close={close}>
          {panelBody(panel)}
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
