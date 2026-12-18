import { useState } from 'react'
import { examples, input, range, spoken, type Token } from '../fixtures/L02'
import { Paint, Tokenizer } from './Artwork'
import { Icon } from './Icons'
import type { Scene } from './state'

const ink = '#27221f'
const colors = [
  { face: 'url(#sky)', side: 'url(#blue)', band: '#97cff6' },
  { face: 'url(#butter)', side: 'url(#gold)', band: '#ffce80' },
  { face: 'url(#lilac)', side: 'url(#violet)', band: '#d2b1f5' },
]
const color = (token: Token) => colors[token.text.startsWith(' ') ? 2 : token.start === 0 ? 0 : 1]

function Label({
  x,
  y,
  text,
  fill = 'var(--neutral)',
  size = 17,
}: {
  x: number
  y: number
  text: string
  fill?: string
  size?: number
}) {
  const width = Math.ceil(text.length * size * 0.61) + 32
  return (
    <g transform={`translate(${x} ${y})`} data-label="">
      <rect x={-width / 2 + 1} y="-15" width={width} height="35" rx="17.5" fill={ink} />
      <rect
        x={-width / 2}
        y="-17"
        width={width}
        height="35"
        rx="17.5"
        stroke={ink}
        strokeWidth="2"
        fill={fill}
      />
      <text y="6" textAnchor="middle" fill={ink} fontSize={size} fontWeight="750">
        {text}
      </text>
    </g>
  )
}

// Positions are literal character offsets, shared by the tape, the split and the ID row.
function Tape({
  x,
  y,
  pitch,
  selected,
}: {
  x: number
  y: number
  pitch: number
  selected?: Token
}) {
  const width = input.length * pitch
  return (
    <g id="input" transform={`translate(${x} ${y})`} aria-hidden="true">
      <g stroke={ink} strokeWidth="2">
        <rect x="-9" y="-25" width={width + 18} height="60" rx="12" fill="#c6b8a3" />
        <rect x="-9" y="-28" width={width + 18} height="56" rx="12" fill="url(#paper)" />
      </g>
      {[...input].map((letter, i) => {
        const active = selected && selected.start <= i && i < selected.end
        return (
          <g key={i} data-active={!!active} transform={`translate(${(i + 0.5) * pitch} 0)`}>
            {i > 0 && <path d={`M${-pitch / 2} -17v34`} stroke="#c1b6a7" strokeDasharray="3 3" />}
            {(active || letter === ' ') && (
              <rect
                x={-pitch / 2 + 1}
                y="-20"
                width={pitch - 2}
                height="40"
                rx="4"
                fill={active ? color(selected).band : '#e5ddd0'}
              />
            )}
            {letter === ' ' ? (
              <path
                d="M-6 2v6h12v-6"
                fill="none"
                stroke={ink}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            ) : (
              <text
                textAnchor="middle"
                y="7"
                fontWeight="750"
                fontSize={pitch < 30 ? 21 : 25}
                fill={ink}
              >
                {letter}
              </text>
            )}
          </g>
        )
      })}
      {selected && (
        <path
          d={`M${selected.start * pitch + 2} 22H${selected.end * pitch - 2}`}
          stroke={ink}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

function Arrow({
  x,
  from,
  to,
  delay,
  dotted = false,
}: {
  x: number
  from: number
  to: number
  delay?: number
  dotted?: boolean
}) {
  const path = `M${x} ${from}V${to}`
  return (
    <g aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeDasharray={dotted ? '5 5' : undefined}
        markerEnd="url(#direction)"
      />
      {delay !== undefined && (
        <g opacity="0">
          <circle r="6" stroke={ink} strokeWidth="2" fill="#ffb04e" />
          <animateMotion begin={delay + 's'} dur=".65s" path={path} fill="freeze" />
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            keyTimes="0;.08;.92;1"
            begin={delay + 's'}
            dur=".65s"
          />
        </g>
      )}
    </g>
  )
}

function Printer({
  cx,
  small,
  reduced,
  check,
}: {
  cx: number
  small: boolean
  reduced: boolean
  check: boolean
}) {
  return (
    <>
      <Arrow x={cx} from={125} to={small ? 168 : 178} delay={reduced ? undefined : 0} dotted />
      <g id="tokenizer" transform={small ? 'translate(194 264)' : 'translate(391 278) scale(1.13)'}>
        <Tokenizer />
      </g>
      <Label x={cx} y={small ? 389 : 416} text="Tokenizer A" fill="var(--violet)" />
      <text
        x={cx}
        y={small ? 430 : 460}
        textAnchor="middle"
        fill="var(--read)"
        fontSize="16"
        fontWeight="650"
      >
        {check ? 'How many tokens in all?' : 'Same word, same token count?'}
      </text>
    </>
  )
}

function Tile({
  token,
  x,
  y,
  width,
  small,
  active,
  select,
  withId,
}: {
  token: Token
  x: number
  y: number
  width: number
  small: boolean
  active: boolean
  select: () => void
  withId: boolean
}) {
  const { face, side } = color(token)
  return (
    <g transform={`translate(${x} ${y})`} className="tokenTile">
      <g stroke={ink} strokeWidth="2">
        <rect x={-width / 2} y="-25" width={width} height="60" rx="11" fill={side} />
        <rect x={-width / 2} y="-28" width={width} height="54" rx="11" fill={face} />
        <path d={`M${10 - width / 2} -24H${width / 2 - 10}`} stroke="white" opacity=".8" />
        {active && (
          <rect x={-width / 2 + 4} y="-24" width={width - 8} height="46" rx="8" fill="none" />
        )}
      </g>
      <foreignObject x={-width / 2} y="-28" width={width} height="56">
        <button
          className="tokenButton"
          style={{ fontSize: small ? 18 : 24 }}
          aria-pressed={active}
          aria-label={
            spoken(token) + ', ' + range(token) + (withId ? ', teaching ID ' + token.id : '')
          }
          onClick={select}
        >
          {token.text.startsWith(' ') && <span className="spaceMark" />}
          {token.text.trim()}
        </button>
      </foreignObject>
    </g>
  )
}

type Props = { scene: Scene; reduced: boolean; small: boolean; join: () => void }
export function TokenDiagram({ scene, small, reduced, join }: Props) {
  const { step, primary } = scene
  const comparing = step.key === 'compare'
  const decoding = step.key === 'decode'
  const hidden = step.key === 'predict' || step.key === 'check'
  const withId = !hidden && step.key !== 'split'
  const useB = comparing && !primary
  const example = useB ? examples.b : examples.a
  const [picked, pick] = useState<number>()
  const selected = picked === undefined ? undefined : example.tokens[picked]
  const pitch = small ? 21 : 36
  const cx = small ? 185 : 380
  const left = cx - (input.length * pitch) / 2
  const tileY = small ? 184 : 200
  const idY = small ? 275 : 316
  const firstWord = example.tokens.filter((t) => t.end <= input.indexOf(' ')).length
  const message = selected
    ? range(selected) +
      (selected.text.startsWith(' ') ? ' · Includes the space' : ' · ' + selected.text)
    : 'Select a token to see its range'
  const heading = hidden
    ? 'Input text'
    : 'Tokenizer ' + (useB ? 'B' : 'A') + ' · ' + example.count + ' tokens'
  return (
    <>
      <title id="picture-title">{hidden ? 'Input to tokenizer A' : heading}</title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <Label x={cx} y={25} text={heading} fill={hidden ? 'var(--neutral)' : 'var(--violet)'} />
      <Tape x={left} y={81} pitch={pitch} selected={selected} />
      {hidden ? (
        <Printer cx={cx} reduced={reduced} small={small} check={step.key === 'check'} />
      ) : (
        <>
          {!small && (
            <g fontSize="15" fontWeight="750" fill="var(--read)" textAnchor="middle">
              <text x="54" y="87">
                Text
              </text>
              <text x="54" y={tileY + 4}>
                Tokens
              </text>
              {withId && (
                <text x="54" y={idY - 7}>
                  Teaching
                  <tspan x="54" dy="20">
                    IDs
                  </tspan>
                </text>
              )}
            </g>
          )}
          <g id="tokens">
            {example.tokens.map((token, i) => {
              const x = left + ((token.start + token.end) * pitch) / 2
              const width = token.text.length * pitch - (small ? 6 : 12)
              return (
                <g key={token.start}>
                  <path
                    d={`M${x - width / 2} 124v2q0 5 5 5h${width - 10}q5 0 5 -5v-2`}
                    stroke="var(--ink)"
                    fill="none"
                    strokeWidth="1.8"
                  />
                  <Arrow
                    x={x}
                    from={131}
                    to={tileY - 35}
                    delay={!reduced && !withId ? i * 0.7 : undefined}
                  />
                  <Tile
                    {...{ token, x, width, small, withId }}
                    y={tileY}
                    active={picked === i}
                    select={() => pick(picked === i ? undefined : i)}
                  />
                </g>
              )
            })}
          </g>
          {withId && (
            <g id="ids">
              {example.tokens.map((token, i) => {
                const x = left + ((token.start + token.end) * pitch) / 2
                return (
                  <g key={token.start}>
                    <Arrow
                      x={x}
                      from={tileY + 41}
                      to={idY - 29}
                      delay={!reduced && !decoding ? i * 0.7 : undefined}
                    />
                    <g transform={`translate(${x} ${idY})`} data-label="">
                      <rect
                        x={small ? -28 : -35}
                        y="-21"
                        width={small ? 56 : 70}
                        height="44"
                        rx="11"
                        fill={ink}
                      />
                      <rect
                        x={small ? -28 : -35}
                        y="-22"
                        width={small ? 56 : 70}
                        height="42"
                        rx="11"
                        fill={color(token).face}
                        stroke={ink}
                        strokeWidth="2"
                      />
                      <text
                        y="6"
                        fontSize={small ? 15 : 19}
                        fontWeight="800"
                        textAnchor="middle"
                        fill={ink}
                      >
                        ID {token.id}
                      </text>
                    </g>
                  </g>
                )
              })}
            </g>
          )}
          {decoding && (
            <g id="output">
              <path
                d={`M${left} ${idY + 31}v2q0 7 7 7H${2 * cx - left - 7}q7 0 7 -7v-2`}
                stroke="var(--ink)"
                strokeWidth="2"
                fill="none"
              />
              <Arrow x={cx} from={idY + 40} to={idY + 66} delay={reduced ? undefined : 0} />
              <Label x={cx} y={idY + 94} text={example.decoded} size={20} fill="var(--mint)" />
            </g>
          )}
          <text
            role="status"
            className="rangeStatus"
            x={cx}
            y={decoding ? idY + 148 : withId ? idY + 68 : tileY + 105}
            fill="var(--read)"
            textAnchor="middle"
            fontSize={small ? 15 : 17}
            fontWeight="650"
          >
            {message}
          </text>
          {step.key === 'ids' && (
            <foreignObject x={cx - 108} y={idY + 88} width="216" height="65">
              <button className="primary join" onClick={join}>
                Join all three <Icon name="arrow" />
              </button>
            </foreignObject>
          )}
          {!withId && (
            <Label
              x={cx}
              y={tileY + 173}
              size={small ? 16 : 17}
              text={
                firstWord +
                ' tokens + ' +
                (example.count - firstWord) +
                ' token = ' +
                example.count +
                ' tokens'
              }
              fill="var(--mint)"
            />
          )}
          {comparing && (
            <Label
              x={cx}
              y={idY + 121}
              text={
                useB
                  ? examples.a.sequence + ' → ' + example.sequence
                  : example.sequence + ' · Teaching IDs'
              }
            />
          )}
        </>
      )}
    </>
  )
}
