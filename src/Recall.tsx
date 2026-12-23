import { useState, type ReactNode } from 'react'
import { exercises, type Problem } from '../fixtures/recall'
import type { Progress, Response } from './state'

export type AnswerProps = { seen: boolean; respond: (answer: Response) => void }

export function Answers({
  problem,
  seen,
  respond,
  children,
}: AnswerProps & { problem: Problem; children?: ReactNode }) {
  const [result, setResult] = useState<{ index: number; helped: boolean }>()
  const { answers, question } = problem
  const reveal = result?.index === -1
  const selected = result && (reveal ? answers.find((a) => a.correct)! : answers[result.index])
  function choose(index: number) {
    if (index === result?.index) return
    setResult({ index, helped: seen })
    respond(index === -1 ? 'reveal' : answers[index].correct ? 'right' : 'wrong')
  }
  return (
    <div className="answers">
      <p>{question}</p>
      {seen && !result && (
        <p className="practiceNote">Practice round · You’ve seen feedback for this question.</p>
      )}
      {answers.map((answer, i) => (
        <button
          className="option"
          key={i}
          aria-pressed={i === result?.index}
          onClick={() => choose(i)}
        >
          <span>{i + 1}</span>
          {answer.label}
        </button>
      ))}
      {selected ? (
        <>
          <p role="status" className={reveal ? '' : selected.correct ? 'success' : 'caution'}>
            <strong>
              {reveal
                ? 'Worked answer'
                : selected.correct
                  ? result.helped
                    ? 'Correct with help'
                    : 'Correct'
                  : 'Try again'}{' '}
              ·{' '}
            </strong>
            {reveal && selected.label + ' '}
            {selected.feedback}
          </p>
          {children}
        </>
      ) : (
        <button className="link" onClick={() => choose(-1)}>
          Reveal reasoning
        </button>
      )}
    </div>
  )
}

type Scores = Progress['recall']
export function SectionRecall({
  scores,
  onScore,
}: {
  scores: Scores
  onScore: (scores: Scores) => void
}) {
  const [followup, select] = useState(scores.support !== null)
  const item = exercises[Number(followup)]
  const field = followup ? 'buffering' : 'support'
  return (
    <>
      <div className="tokenSwitch recallCases" role="group" aria-label="Recall case">
        {['Ticket history', 'Buffering'].map((label, i) => (
          <button
            key={label}
            className={followup === !!i ? 'primary' : 'raised'}
            aria-pressed={followup === !!i}
            onClick={() => select(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div key={item.title}>
        <h3>{item.title}</h3>
        <p>Close your notes. Explain the cause aloud before checking your answer.</p>
        {!followup && (
          <p>
            <strong>
              Why can shorter input improve time to first token without shortening the generated
              answer?
            </strong>
          </p>
        )}
        <p>{item.prompt}</p>
        <details className="diagramReading">
          <summary>Compare with a worked answer</summary>
          {item.worked.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <h3>Score your explanation</h3>
          <p>Give yourself one point for each statement you could explain unaided.</p>
          <ul>
            {item.criteria.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <div className="tokenSwitch" role="group" aria-label="Self-score">
            {[0, 1, 2, 3].map((n) => (
              <button
                key={n}
                className={scores[field] === n ? 'primary' : 'raised'}
                aria-pressed={scores[field] === n}
                onClick={() => onScore({ ...scores, [field]: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </details>
        <p role="status">
          {scores[field] !== null && 'Self-score · ' + scores[field] + ' / 3. '}
          {followup
            ? 'Self-scores stay separate from lesson checks.'
            : 'Return to Practice later to try the same symptom with a different cause.'}
        </p>
      </div>
    </>
  )
}
