import { useState } from 'react'
import { lesson as profileLesson } from '../fixtures/L01'
import { examples } from '../fixtures/L02'
import { insight, positions } from '../fixtures/L03'
import { calculations, distribution, insight as decodingInsight } from '../fixtures/L04'
import { insight as replyInsight } from '../fixtures/L05'
import { decision, diagnosis, insight as timingInsight } from '../fixtures/L06'
import { insight as selectionInsight, readings } from '../fixtures/L07'
import { Icon } from './Icons'
import type { Show } from './Course'
import type { Scene } from './state'

type Nav = { scene: Scene; go: (i: number, variant?: string) => void; show: Show }
export function Controls({ scene, go, show }: Nav) {
  const {
    index,
    data: { keys, labels },
  } = scene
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

function Predict({ scene }: Pick<Nav, 'scene'>) {
  const choosing = scene.id === 'L06' && scene.step.key === 'batch'
  const prediction = choosing
    ? decision
    : scene.step.key === 'compare'
      ? diagnosis
      : scene.data.prediction
  const [pick, set] = useState<number>()
  return (
    <>
      <div className="idea">
        <Icon name="bulb" size={20} />
        <div>
          <b>{choosing ? 'Choose a policy' : 'Make a prediction'}</b>
          {prediction.question}
        </div>
      </div>
      {prediction.choices.map(({ label }, i) => (
        <button className="option" aria-pressed={pick === i} key={label} onClick={() => set(i)}>
          <span>{scene.id === 'L07' ? i + 1 : i ? 'B' : 'A'}</span>
          {label}
        </button>
      ))}
      {pick !== undefined && <p role="status">{prediction.choices[pick].feedback}</p>}
    </>
  )
}
function Check({
  scene,
  go,
  show,
  attempt,
}: {
  scene: Scene
  go: Nav['go']
  show: Show
  attempt: (correct: boolean) => void
}) {
  const [choice, pick] = useState<number>()
  const { lesson, guide, keys } = scene.data
  const answers = lesson.check.answers
  const solution = answers.find((answer) => answer.correct)!
  const lastWord = String(positions.length)
  if (scene.id === 'L03' && scene.variant.id !== lastWord) {
    return (
      <>
        <p>{scene.step.explanation}</p>
        <button className="link" onClick={() => go(scene.index, lastWord)}>
          Skip to question <Icon name="arrow" />
        </button>
      </>
    )
  }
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
          <span>{scene.id === 'L07' ? i + 1 : 'ABC'[i]}</span>
          {answer.label}
        </button>
      ))}
      {choice === undefined ? (
        <button className="link" onClick={() => pick(-1)}>
          Reveal reasoning
        </button>
      ) : (
        <>
          <p
            className={choice < 0 ? '' : answers[choice].correct ? 'success' : 'caution'}
            role="status"
          >
            <strong>
              {choice < 0 ? 'Answer' : answers[choice].correct ? 'Correct' : 'Try again'} ·{' '}
            </strong>
            {(choice < 0 ? solution : answers[choice]).feedback}
          </p>
          <button
            className="link"
            onClick={() =>
              go(
                keys.indexOf(guide.revisit),
                scene.id === 'L03'
                  ? '2'
                  : scene.id === 'L04'
                    ? 'sample'
                    : scene.id === 'L06'
                      ? scene.variant.id.split('_')[0]
                      : undefined,
              )
            }
          >
            {guide.retry}
          </button>
        </>
      )}
      <button className="link" onClick={() => show('Interview')}>
        Interview follow-up <Icon name="arrow" />
      </button>
    </>
  )
}
function ProfileDetails({ scene, go }: Nav) {
  const { index, step } = scene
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
      {(index === 3 || index === 4) && (
        <button
          className="switch"
          role="switch"
          aria-checked={on}
          onClick={() => go(3, on ? 'off' : 'on')}
        >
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
            {profileLesson.variants.map(({ id, steps }) => (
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
function TokenDetails({ scene, go }: Nav) {
  const { step, primary, data } = scene
  const ideas: Record<string, [string, string]> = {
    split: [
      'Try it',
      'Select a token in the diagram. Which characters light up when you select the last one?',
    ],
    ids: [
      'Teaching IDs',
      'These numbers are labels in a fictional vocabulary. Use the tokenizer paired with your model.',
    ],
    decode: [
      'A space is part of the text',
      'Here the decoder restores every character. Some real tokenizers change the text before they split it.',
    ],
    compare: primary
      ? [
          'What stays fixed?',
          'Keep the message unchanged. Which part can B represent with fewer tokens?',
        ]
      : [
          'Count the request',
          'The count fell from ' +
            examples.a.count +
            ' to ' +
            examples.b.count +
            ' tokens. For a real limit, count the full formatted chat, including any role markers.',
        ],
  }
  const [title, body] = ideas[step.key]
  return (
    <>
      <p>{step.explanation}</p>
      {step.key === 'compare' && (
        <div className="tokenSwitch" role="group" aria-label="Choose a tokenizer">
          {data.lesson.variants.map(({ label, id }, i) => (
            <button
              key={label}
              className={primary === (i === 0) ? 'primary' : 'raised'}
              aria-pressed={primary === (i === 0)}
              onClick={() => go(scene.index, id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="idea">
        <Icon name="bulb" size={20} />
        <div>
          <b>{title}</b>
          {body}
        </div>
      </div>
    </>
  )
}
export function PositionPicker({ scene, go }: Pick<Nav, 'scene' | 'go'>) {
  return (
    <div role="group" aria-label="Select a position" className="tokenSwitch">
      {positions.map((position) => {
        const selected = scene.variant.id === String(position)
        return (
          <button
            key={position}
            className={selected ? 'primary' : 'raised'}
            aria-pressed={selected}
            aria-label={'Position ' + position}
            onClick={() => {
              if (!selected) go(scene.index, String(position))
            }}
          >
            {position}
          </button>
        )
      })}
    </div>
  )
}
export function SelectionReading({ stepKey }: { stepKey: string }) {
  const { title, paragraphs } = readings[stepKey]
  return (
    <details key={stepKey} className="diagramReading">
      <summary>
        <Icon name="right" size={14} />
        {title}
      </summary>
      {paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </details>
  )
}

function ConceptDetails({ scene: { step, variant } }: Nav) {
  const decoding = 'settings' in variant
  const [title, body] =
    'floorPercent' in variant
      ? selectionInsight(step.key, variant.floorPercent)
      : 'timing' in variant
        ? timingInsight(step.key, variant.id)
        : 'frame' in step
          ? replyInsight(step.key, step.frame)
          : decoding
            ? decodingInsight(step.key, distribution(variant.settings.temperature))
            : insight(step.key, variant.id)
  const math = decoding && calculations[step.key]
  return (
    <>
      <p>{step.explanation}</p>
      <div className="idea">
        <Icon name="bulb" size={20} />
        <div>
          <b>{title}</b>
          {body}
        </div>
      </div>
      {math && (
        <details key={step.key} className="calculation">
          <summary>
            <Icon name="right" size={14} />
            Show the math
          </summary>
          {math.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </details>
      )}
    </>
  )
}
export function Guide(props: Nav & { viewed: string[]; attempt: (correct: boolean) => void }) {
  const { scene, viewed, show } = props
  const {
    step,
    index,
    data: { keys, goals, guide },
  } = scene
  return (
    <aside className="rail" aria-label="Lesson guide">
      <section className="card guide" id="guide" tabIndex={-1} aria-labelledby="guide-title">
        <div className="row eyebrow">
          Step {index + 1} / {keys.length}
          <b className={'pill phase phase' + step.status.split(' ')[0]}>{step.status}</b>
        </div>
        <h2 id="guide-title">{step.heading}</h2>
        {step.key === 'check' ? (
          <Check key={scene.variant.id} {...props} />
        ) : step.key === 'predict' ||
          step.key === 'batch' ||
          (scene.id === 'L06' &&
            step.key === 'compare' &&
            scene.variant.id.startsWith('original')) ? (
          <>
            <p>{step.explanation}</p>
            <Predict key={step.key} scene={scene} />
          </>
        ) : scene.id === 'L02' ? (
          <TokenDetails {...props} />
        ) : scene.id === 'L01' ? (
          <ProfileDetails {...props} />
        ) : (
          <ConceptDetails {...props} />
        )}
        {scene.id === 'L07' && <SelectionReading stepKey={step.key} />}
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
            <span className={viewed.includes(guide.goalSteps[i]) ? 'done' : ''}>
              {viewed.includes(guide.goalSteps[i]) && <Icon name="check" size={13} />}
            </span>
            {goal}
          </div>
        ))}
      </section>
    </aside>
  )
}
export function Timeline({ scene, go, viewed }: Nav & { viewed: string[] }) {
  const {
    index,
    data: { labels, keys },
  } = scene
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
