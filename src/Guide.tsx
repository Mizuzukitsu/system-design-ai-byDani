import { useState } from 'react'
import { lesson, prediction, labels, goals, keys, type Step } from '../fixtures/L01'
import { Icon } from './Icons'
import type { Show } from './Course'
import type { Progress } from './state'

type Nav = { index: number; go: (i: number, profile?: boolean) => void; show: Show }
export function Controls({ index, go, show }: Nav) {
  const end = index === keys.length - 1
  return (
    <div className="controls">
      <button className="raised" disabled={index === 0} onClick={() => go(index - 1)}>
        <Icon name="arrow" turn={180} />
        Back
      </button>
      <button className="primary" onClick={() => (end ? show('Review') : go(index + 1))}>
        {end ? 'Review lesson' : 'Next · ' + labels[index + 1]}
        <Icon name="arrow" />
      </button>
    </div>
  )
}

function Predict() {
  const [pick, set] = useState<number>()
  return (
    <>
      <div className="idea">
        <Icon name="bulb" size={20} />
        <div>
          <b>Make a prediction</b>
          {prediction.question}
        </div>
      </div>
      {prediction.choices.map(({ label }, i) => (
        <button className="option" aria-pressed={pick === i} key={label} onClick={() => set(i)}>
          <span>{i ? 'B' : 'A'}</span>
          {label}
        </button>
      ))}
      {pick !== undefined && <p role="status">{prediction.choices[pick].feedback}</p>}
    </>
  )
}
function Check({
  go,
  show,
  attempt,
}: {
  go: Nav['go']
  show: Show
  attempt: (correct: boolean) => void
}) {
  const [choice, pick] = useState<number>()
  const answers = lesson.check.answers
  return (
    <>
      <p>{lesson.check.question}</p>
      {answers.map((answer, i) => (
        <button
          className="option"
          key={i}
          aria-pressed={i === choice}
          onClick={() => {
            pick(i)
            attempt(answer.correct)
          }}
        >
          <span>{'ABC'[i]}</span>
          {answer.label}
        </button>
      ))}
      {choice === undefined ? (
        <button className="link" onClick={() => pick(-1)}>
          Reveal reasoning
        </button>
      ) : (
        <>
          <p className={choice < 0 ? '' : answers[choice].correct ? 'success' : 'caution'} role="status">
            <strong>
              {choice < 0 ? 'Answer' : answers[choice].correct ? 'Correct' : 'Try again'} ·{' '}
            </strong>
            {answers[choice < 0 ? 1 : choice].feedback}
          </p>
          <button className="link" onClick={() => go(3)}>
            Revisit the profile
          </button>
        </>
      )}
      <button className="link" onClick={() => show('Interview')}>
        Interview follow-up <Icon name="arrow" />
      </button>
    </>
  )
}
function Details({ index, step, go }: Nav & { step: Step }) {
  const on = !!step.metrics[2].value
  const ideas = [
    null,
    [
      'Training and inference',
      'Training adjusts weights using examples. Inference uses those weights to answer a request. Only inference happens here.',
    ],
    [
      'Missing evidence',
      'A guess could be right by chance. Check the input before trusting a personal detail.',
    ],
    [
      'What changed',
      on
        ? 'B now carries one name. The app supplied it. The model still has the same weights.'
        : 'B carries zero names. The profile still exists, but the app leaves it out.',
    ],
    [
      'Design choice',
      'Ask again for a one-time preference. Use an editable profile if the person wants it to carry over.',
    ],
  ][index]
  return (
    <>
      <p>{step.explanation}</p>
      {!index && <Predict />}
      {(index === 3 || index === 4) && (
        <button className="switch" role="switch" aria-checked={on} onClick={() => go(3, !on)}>
          <i />
          Saved profile <strong>{on ? 'On' : 'Off'}</strong>
        </button>
      )}
      {index === 4 && (
        <table>
          <caption>Request B in each run</caption>
          <thead>
            <tr>
              <th>Profile</th>
              <th>Names</th>
              <th>Reply</th>
            </tr>
          </thead>
          <tbody>
            {lesson.variants.map(({ id, steps }) => (
              <tr key={id} className={(id === 'on') === on ? 'current' : ''}>
                <td>{id}</td>
                <td>{steps[3].metrics[2].value}</td>
                <td>{steps[3].events.at(-1)?.payload}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {ideas && (
        <div className="idea">
          <Icon name="bulb" size={20} />
          <div>
            <b>{ideas[0]}</b>
            {ideas[1]}
          </div>
        </div>
      )}
    </>
  )
}
export function Guide(props: Nav & { step: Step; p: Progress; attempt: (correct: boolean) => void }) {
  const { step, index, go, show, p, attempt } = props
  return (
    <aside className="rail" aria-label="Lesson guide">
      <section className="card guide">
        <div className="row eyebrow">
          Step {index + 1} / {keys.length}
          <b className={'pill phase phase' + index}>{step.status}</b>
        </div>
        <h2>{step.heading}</h2>
        {step.key === 'check' ? <Check go={go} show={show} attempt={attempt} /> : <Details {...props} />}
        <div className="bottom">
          <button className="link notes" onClick={() => show('Lesson notes')}>
            <Icon name="info" />
            Lesson notes & sources
          </button>
          <Controls {...props} />
          <div className="shortcuts">
            <Icon name="keyboard" /> ← → step · R replay <span>· Space pause</span>
          </div>
        </div>
      </section>
      <section className="card objectives">
        <h3 className="eyebrow">You’ll learn</h3>
        {goals.map((goal, i) => (
          <div key={goal}>
            <span className={p.viewed.includes(keys[i + 1]) ? 'done' : ''}>
              {p.viewed.includes(keys[i + 1]) && <Icon name="check" size={13} />}
            </span>
            {goal}
          </div>
        ))}
      </section>
    </aside>
  )
}
export function Timeline({ index, go, viewed }: { index: number; go: Nav['go']; viewed: string[] }) {
  return (
    <nav className="card timeline" aria-label="Lesson steps">
      <div className="row">
        <b className="eyebrow">In this lesson</b>
        <strong>{labels[index]}</strong>
        <span>
          Step {index + 1} of {keys.length}
        </span>
      </div>
      <div className="track">
        {labels.map((label, i) => (
          <button
            key={label}
            aria-label={label}
            aria-current={i === index ? 'step' : undefined}
            onClick={() => go(i)}
          >
            <b className={viewed.includes(keys[i]) ? 'seen' : ''}>{i + 1}</b>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
