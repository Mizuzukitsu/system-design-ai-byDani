import type { ReactNode } from 'react'
import {
  assemble,
  stack,
  initialInput,
  contributors,
  challenge,
  comparisons,
  fields,
  options,
  outcomes,
  selectionId,
  type Option,
  type RequestDraft,
} from '../fixtures/C01'
import { Label, Model, Packet, Paint } from './Artwork'
import { Icon } from './Icons'
import type { Scene } from './state'

type Layout = { small: boolean; reduced: boolean }
type DraftProps = Layout & { draft: RequestDraft }
const ink = '#27221f'

export function RequestControls({
  scene,
  go,
}: {
  scene: Scene
  go: (index: number, variant?: string) => void
}) {
  const { step, variant, index } = scene
  if (!('selected' in variant) || !['build', 'inspect', 'reply', 'trace'].includes(step.key))
    return null
  const { selected } = variant
  return (
    <div className="requestControls" role="group" aria-label="Include in request">
      {options.map((key) => {
        const on = selected.includes(key)
        return (
          <button
            key={key}
            className={on ? 'primary' : 'raised'}
            aria-pressed={on}
            onClick={() =>
              go(
                index,
                selectionId(on ? selected.filter((value) => value !== key) : [...selected, key]),
              )
            }
          >
            <span aria-hidden="true">{on && <Icon name="check" size={14} />}</span>
            {fields[key].label}
          </button>
        )
      })}
      {step.key === 'build' && (
        <button className="raised inspectorLink" onClick={() => go(index + 1)}>
          <Icon name="search" />
          Open inspector
        </button>
      )}
    </div>
  )
}

function Text({
  x = 0,
  y,
  size = 19,
  anchor = 'middle',
  children,
}: {
  x?: number
  y: number
  size?: number
  anchor?: 'middle' | 'start' | 'end'
  children: ReactNode
}) {
  return (
    <text data-label="" x={x} y={y} fontSize={size} textAnchor={anchor}>
      {children}
    </text>
  )
}
function Arrow({ path, reduced }: { path: string; reduced: boolean }) {
  return (
    <>
      <path
        d={path}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2.5"
        markerEnd="url(#direction)"
      />
      {!reduced && <Packet path={path} color={0} order={0} />}
    </>
  )
}
function Database() {
  return (
    <g id="database" stroke={ink} strokeWidth="2.3" strokeLinejoin="round">
      <ellipse
        cy="67"
        rx="72"
        ry="25"
        fill="#604424"
        stroke="none"
        opacity=".23"
        filter="url(#shadow)"
      />
      {[29, -3, -35].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M-65 0v30a65 25 0 0 0 130 0V0Z" fill="url(#blue)" />
          <path d="M-61 12Q-44 27 -6 28" stroke="white" opacity=".65" fill="none" />
          <ellipse rx="65" ry="25" fill="url(#sky)" />
          <path d="M-46 32l18 5" stroke="#487399" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="33" r="4.3" fill="#d6ecbf" />
          <circle cx="52" cy="28" r="3.3" fill="#ffefbe" />
        </g>
      ))}
      <path d="M-32 -41l31 -14 33 16 -30 15 -13 -6 -15 2 4 -8Z" fill="url(#paper)" />
      <path d="M-11 -41l13 6m-2 -10 12 6" strokeLinecap="round" stroke="#487399" />
    </g>
  )
}
function Vault() {
  return (
    <g id="vault" stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
      <ellipse
        cy="64"
        rx="74"
        ry="20"
        fill="#604424"
        stroke="none"
        opacity=".2"
        filter="url(#shadow)"
      />
      <path d="M-64 -37L-14 -62 66 -23 66 40 14 67 -64 28Z" fill="url(#butter)" />
      <path d="M14 2L66 -23V40L14 67Z" fill="url(#gold)" />
      <g transform="translate(-65 -37) skewY(26.56)">
        <rect width="80" height="66" rx="5" fill="#ecbb74" />
        <rect x="7" y="7" width="66" height="52" rx="4" fill="url(#butter)" />
        <path d="M4 13h8v9H4ZM4 44h8v9H4Z" fill="#fdf7ed" />
        <circle cx="42" cy="33" r="17" fill="#c89755" />
        <circle cx="42" cy="33" r="11" fill="url(#paper)" />
        <path d="M42 13v20l16 10M42 33 26 43" strokeWidth="4" strokeLinecap="round" />
        <circle cx="42" cy="33" r="4" fill="var(--sky)" />
      </g>
      <path d="M25 4L58 -12M25 12L58 -4" stroke="#96683b" />
    </g>
  )
}

const actorFill = { app: 'url(#sky)', model: 'url(#green)', user: 'url(#butter)' }
type Actor = keyof typeof actorFill
function ActorMark({ actor }: { actor: Actor }) {
  const shape = {
    app: 'M1 3H21V19H1Z M1 8H21 M5 5.5H6 M9 5.5H10 M5 12H12 M5 15H17',
    model:
      'M11 1V5 M4 5H18Q21 5 21 9V16Q21 20 18 20H4Q1 20 1 16V9Q1 5 4 5Z M7 10V12 M15 10V12 M8 16H14',
    user: 'M16 6A5 5 0 1 1 6 6A5 5 0 1 1 16 6 M2 21V19Q2 14 11 14Q20 14 20 19V21Z',
  }
  return (
    <path
      d={shape[actor]}
      fill="none"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  )
}

function SectionLine({ y, small, title }: { y: number; small: boolean; title: string }) {
  const w = small ? 174 : 326
  const size = small ? 16 : 20
  const gap = title.length * size * 0.31 + 12
  return (
    <g transform={`translate(0 ${y})`}>
      <path d={`M${-w} 0H${-gap} M${gap} 0H${w}`} stroke="var(--line)" strokeWidth="1.6" />
      <Text y={size * 0.34} size={size}>
        {title}
      </Text>
    </g>
  )
}

function Outside({ small, y, children }: { small: boolean; y: number; children: ReactNode }) {
  const w = small ? 348 : 652
  return (
    <g transform={`translate(0 ${y})`}>
      <rect
        x={-w / 2}
        y="-18"
        width={w}
        height="36"
        rx="8"
        fill="var(--sheet)"
        stroke="var(--line)"
        strokeWidth="1.8"
        strokeDasharray="6 4"
      />
      <Text size={small ? 14 : 17} y={6}>
        {children}
      </Text>
    </g>
  )
}

function Overview({ small, reduced }: Layout) {
  const w = small ? 348 : 652
  const tag = small ? 79 : 132
  const pitch = small ? 42 : 46
  const h = pitch - 7
  return (
    <>
      <SectionLine title="Initial context" small={small} y={15} />
      <SectionLine title="Later additions" small={small} y={small ? 215 : 233} />
      {stack.map(({ actor, label, short }, i) => {
        const y = 33 + i * pitch + (i >= 4 ? (small ? 32 : 34) : 0)
        const optional = i === 4 || i === 5
        return (
          <g
            data-art=""
            data-part={i}
            data-actor={actor}
            opacity={i >= 4 && !reduced ? 0.3 : 1}
            key={label}
            transform={`translate(${-w / 2} ${y})`}
            fill={ink}
          >
            {i >= 4 && !reduced && (
              <animate
                attributeName="opacity"
                values="0.3;1"
                begin={(i - 4) * 0.18 + 's'}
                dur=".18s"
                fill="freeze"
              />
            )}
            <rect y="2" width={w} height={h} rx="8" />
            <rect width={w} height={h} rx="8" stroke={ink} strokeWidth="1.8" fill="url(#paper)" />
            <path
              d={`M8 0H${tag}V${h}H8Q0 ${h} 0 ${h - 8}V8Q0 0 8 0Z`}
              fill={actorFill[actor]}
              stroke={ink}
              strokeWidth="1.8"
            />
            <g transform={small ? 'translate(6 10) scale(.66)' : 'translate(14 8)'}>
              <ActorMark actor={actor} />
            </g>
            <text x={small ? 49 : 83} y={h / 2 + 6} fontSize={small ? 14 : 20}>
              {contributors[actor]}
            </text>
            <text
              x={tag + (small ? 10 : 21)}
              y={h / 2 + 6}
              fontSize={small ? 16 : 19}
              textAnchor="start"
            >
              {small ? short : label}
            </text>
            {optional && (
              <text
                x={w - (small ? 10 : 17)}
                y={h / 2 + 5}
                fontSize={small ? 13 : 15}
                textAnchor="end"
                fontWeight="550"
              >
                optional
              </text>
            )}
          </g>
        )
      })}
      <Outside small={small} y={small ? 438 : 466}>
        {small
          ? 'Outside · Omitted records, key vault'
          : 'Outside context · Omitted records and the credential vault'}
      </Outside>
    </>
  )
}

function Inputs({ small }: Layout) {
  const w = small ? 348 : 644
  const h = small ? 91 : 96
  return (
    <>
      <SectionLine title="What each part contributes" small={small} y={19} />
      {initialInput.map(({ actor, label, short, detail, purpose }, i) => (
        <g
          key={label}
          data-art=""
          data-actor={actor}
          transform={`translate(${-w / 2} ${44 + i * (small ? 105 : 112)})`}
          fill={ink}
        >
          <rect y="3" width={w} height={h} rx="10" />
          <rect width={w} height={h} rx="10" stroke={ink} strokeWidth="2" fill="url(#paper)" />
          <path
            d={`M0 10Q0 0 10 0H${w - 10}Q${w} 0 ${w} 10V${small ? 30 : 42}H0Z`}
            fill={actorFill[actor]}
            stroke={ink}
            strokeWidth="2"
          />
          <text x={14} y={small ? 21 : 28} fontSize={small ? 15 : 20} textAnchor="start">
            {small ? short : label}
          </text>
          <text x={w - 14} y={small ? 21 : 28} fontSize={small ? 15 : 18} textAnchor="end">
            {contributors[actor]}
          </text>
          <text x={14} y={small ? 54 : 76} fontSize={small ? 17 : 18} textAnchor="start">
            {detail}
          </text>
          <text
            x={small ? 14 : w - 14}
            y={small ? 79 : 76}
            fontSize={small ? 16 : 18}
            fontWeight="500"
            textAnchor={small ? 'start' : 'end'}
          >
            {purpose}
          </text>
        </g>
      ))}
    </>
  )
}

function Lookup({ small, reduced }: Layout) {
  const w = small ? 338 : 524
  const dx = small ? 91 : 163
  const split = small ? 253 : 270
  const branch = small ? 302 : 326
  return (
    <>
      {[
        ['app', 'Tool definition', 'Operation and input schema'],
        ['model', 'Tool request', 'Operation and chosen inputs'],
        ['app', 'Access check', 'May this user read the record?'],
      ].map(([actor, title, detail], i) => {
        const y = small ? 10 + i * 89 : 13 + i * 94
        return (
          <g key={actor + i} transform={`translate(0 ${y})`}>
            <g data-art="" fill={ink}>
              <rect y="2" x={-w / 2} width={w} height="64" rx="9" />
              <rect
                x={-w / 2}
                width={w}
                height="64"
                rx="9"
                stroke={ink}
                strokeWidth="2"
                fill={actorFill[actor as Actor]}
              />
              <text y={23} fontSize={small ? 18 : 20}>
                {contributors[actor as Actor]} · {title}
              </text>
              <text y={51} fontSize={small ? 16 : 18} fontWeight="550">
                {detail}
              </text>
            </g>
            {i < 2 && <Arrow path={small ? 'M0 67V86' : 'M0 67V91'} reduced />}
          </g>
        )
      })}
      <path d={`M0 ${split}V${branch - 24}`} stroke="var(--ink)" strokeWidth="2.5" />
      {[-dx, dx].map((x) => (
        <Arrow key={x} path={`M0 ${branch - 24}H${x}V${branch - 3}`} reduced />
      ))}
      {[true, false].map((ok, i) => (
        <g
          key={i}
          data-art=""
          data-access={ok ? 'allow' : 'deny'}
          transform={`translate(${ok ? -dx : dx} ${branch})`}
          fill={ink}
        >
          {!reduced && <animate attributeName="opacity" values=".4;1" dur=".25s" />}
          <rect
            x={small ? -84 : -145}
            width={small ? 168 : 290}
            height={101}
            rx={10}
            stroke={ink}
            strokeWidth="2"
            fill={ok ? 'url(#green)' : 'url(#butter)'}
          />
          <text y={26} fontSize={small ? 18 : 21}>
            {ok ? 'Allowed' : 'Denied'}
          </text>
          <text y={56} fontSize={small ? 15 : 19} fontWeight="550">
            {ok ? 'Read succeeds' : 'No read runs'}
          </text>
          <text y={83} fontSize={small ? 15 : 19}>
            {ok ? 'Fact returned' : 'Denial returned'}
          </text>
        </g>
      ))}
      <Outside small={small} y={small ? 438 : 465}>
        The credential stays in the app
      </Outside>
    </>
  )
}

function Turns({ small, reduced }: Layout) {
  const size = small ? 15 : 20
  const unit = small ? 78 : 133
  const h = small ? 44 : 49
  return (
    <>
      <SectionLine small={small} y={21} title="While writing a reply" />
      {[0, 1, 2].map((n) => (
        <g
          data-art=""
          key={n}
          transform={`translate(${-unit * 2} ${(small ? 51 : 60) + n * (h + 12)})`}
          fill={ink}
        >
          {['Input', 'Token 1', 'Token 2'].slice(0, n + 1).map((text, i) => (
            <g
              key={text}
              opacity={i > 0 && !reduced ? 0.3 : 1}
              transform={`translate(${i * unit} 0)`}
            >
              {i > 0 && !reduced && (
                <animate
                  attributeName="opacity"
                  values=".3;1"
                  dur=".22s"
                  begin={i * 0.19 + 's'}
                  fill="freeze"
                />
              )}
              <rect
                width={unit - 6}
                height={h}
                rx="8"
                stroke={ink}
                strokeWidth="2"
                fill={i ? 'url(#green)' : 'url(#sky)'}
              />
              <text x={(unit - 6) / 2} y={h / 2 + 6} fontSize={size}>
                {text}
              </text>
            </g>
          ))}
          <text
            x={unit * (n + 1) + 4}
            textAnchor="start"
            fill="var(--ink)"
            fontSize={size}
            y={h / 2 + 6}
          >
            → Next?
          </text>
        </g>
      ))}
      <SectionLine small={small} y={small ? 242 : 269} title="For the next user message" />
      {['App instructions', 'Selected history and results', 'New user message'].map((line, i) => (
        <g
          data-art=""
          key={line}
          fill={ink}
          transform={`translate(0 ${(small ? 265 : 292) + i * 49})`}
        >
          <rect
            x={small ? -170 : -271}
            width={small ? 340 : 542}
            height={39}
            rx={8}
            fill={actorFill[i === 2 ? 'user' : 'app']}
            stroke={ink}
            strokeWidth={2}
          />
          <text y={26} fontSize={small ? 16 : 19}>
            {line}
          </text>
        </g>
      ))}
      <Outside small={small} y={small ? 438 : 465}>
        Outside · Omitted history
      </Outside>
    </>
  )
}

function Prediction({ small }: Layout) {
  const w = small ? 340 : 584
  return (
    <>
      <SectionLine small={small} title="Sent to the model" y={28} />
      {[
        ['Rule', fields.rule.text],
        ['User', fields.question.text],
        ['Old chat', comparisons[0].start],
        ['Profile', fields.zone.text],
      ].map(([name, value], i) => (
        <g
          data-art=""
          key={name}
          transform={`translate(0 ${65 + i * (small ? 72 : 78)})`}
          fill={ink}
        >
          <rect
            x={-w / 2}
            width={w}
            height={56}
            rx={9}
            fill={actorFill[i === 1 ? 'user' : 'app']}
            stroke={ink}
            strokeWidth={2}
          />
          <text textAnchor="start" x={-w / 2 + 12} y={34} fontSize={small ? 15 : 20}>
            {name}
          </text>
          <text textAnchor="end" x={w / 2 - 12} y={34} fontSize={small ? 16 : 21}>
            {value}
          </text>
        </g>
      ))}
      <SectionLine small={small} title="Only in the calendar" y={small ? 376 : 405} />
      <Outside small={small} y={small ? 426 : 457}>
        Revised invitation · {comparisons[1].start}
      </Outside>
    </>
  )
}

function Sources({ small, reduced }: Layout) {
  const width = small ? 164 : 272
  const x = small ? 94 : 192
  return (
    <>
      <Label
        x={0}
        y={small ? 36 : 43}
        text="Lunch rescheduled"
        size={small ? 19 : 23}
        fill="var(--neutral)"
      />
      {comparisons.map(({ source, start }, i) => (
        <g key={source} transform={`translate(${i ? x : -x} ${small ? 103 : 119})`} fill={ink}>
          <g data-art="" stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
            <rect x={-width / 2} y="4" width={width} height="166" rx="12" fill={ink} />
            <rect x={-width / 2} width={width} height="166" rx="12" fill="url(#paper)" />
            <path
              d={`M${-width / 2} 53V12q0 -12 12 -12h${width - 24}q12 0 12 12v41Z`}
              fill={i ? 'url(#green)' : 'url(#butter)'}
            />
            {[-1, 1].map((n) => (
              <rect
                key={n}
                x={n * (width / 2 - 26) - 5}
                y="-12"
                width="10"
                height="24"
                rx="5"
                fill="var(--neutral)"
              />
            ))}
            <g stroke="none">
              <text y="36" fontSize={small ? 17 : 23}>
                {source}
              </text>
              <text y="103" fontSize={small ? 24 : 35}>
                {start}
              </text>
              <text y="144" fontSize={small ? 17 : 21}>
                {i ? '✓ Current' : 'Superseded'}
              </text>
            </g>
          </g>
        </g>
      ))}
      {!small && <Arrow path="M-44 205H44" reduced={reduced} />}
      <Label
        x={0}
        y={small ? 320 : 343}
        text="Moved 1 hour later"
        size={small ? 18 : 22}
        fill="var(--mint)"
      />
      <Label
        x={0}
        y={small ? 399 : 428}
        text="Your profile · UTC+2"
        size={small ? 19 : 22}
        fill="var(--sky)"
      />
    </>
  )
}

function Comparison({ small, reduced }: Layout) {
  const x = small ? 109 : 249
  const w = small ? 140 : 212
  return (
    <>
      <Label
        x={0}
        y={small ? 29 : 39}
        text={fields.question.text}
        size={small ? 19 : 23}
        fill="var(--sky)"
      />
      <Text y={small ? 82 : 102} size={small ? 17 : 20}>
        Same model · Same offset
      </Text>
      {comparisons.map(({ source, start, local, verdict }, i) => {
        const y = (small ? 165 : 199) + i * (small ? 180 : 183)
        return (
          <g key={source} data-example={source} transform={`translate(0 ${y})`}>
            <g data-art="" transform={`translate(${-x} 0)`} fill={ink}>
              <rect x={-w / 2} y="-51" width={w} height="110" rx="14" />
              <rect
                x={-w / 2}
                y="-55"
                width={w}
                height="110"
                rx="14"
                fill="url(#paper)"
                stroke={ink}
                strokeWidth="2.3"
              />
              <path
                d={`M${-w / 2} -8v-33q0 -14 14 -14h${w - 28}q14 0 14 14v33Z`}
                fill={i ? 'url(#green)' : 'url(#butter)'}
                stroke={ink}
                strokeWidth="2.3"
              />
              <text y="-25" fontSize={small ? 16 : 21}>
                {source}
              </text>
              <text y="32" fontSize={small ? 21 : 28}>
                {start}
              </text>
            </g>
            <Text y={-13} size={small ? 17 : 22}>
              {small ? '+2 h' : '+ 2 hours'}
            </Text>
            <Arrow path={small ? 'M-29 11H26' : 'M-127 11H117'} reduced={reduced} />
            <g
              data-art=""
              transform={`translate(${small ? x : x - 57} ${small ? -29 : -18}) scale(${small ? 0.72 : 1})`}
              stroke={ink}
              strokeWidth="3"
              strokeLinecap="round"
            >
              <circle cy="3" r="36" fill="url(#violet)" />
              <circle r="36" fill="url(#paper)" />
              {Array.from({ length: 12 }, (_, n) => (
                <path key={n} d="M0 -30v3" transform={`rotate(${n * 30})`} strokeWidth="2" />
              ))}
              <path d="M0 0V-22" />
              <path
                d="M0 0V-15"
                transform={`rotate(${Number(local.slice(0, 2)) * 30})`}
                strokeWidth="5"
              />
              <circle r="3" fill={ink} />
            </g>
            <Text x={small ? x : x + 44} y={small ? 28 : -6} size={small ? 24 : 34}>
              {local}
            </Text>
            <Label
              x={x}
              y={small ? 56 : 49}
              text={verdict}
              size={small ? 16 : 20}
              padding={small ? 10 : 16}
              fill={i ? 'var(--mint)' : 'var(--apricot)'}
            />
          </g>
        )
      })}
    </>
  )
}

const fieldColor = {
  rule: 'var(--violet)',
  question: 'var(--sky)',
  invite: 'var(--mint)',
  zone: 'var(--mint)',
  tool: 'var(--apricot)',
}

function Build({ small, reduced, draft }: DraftProps) {
  const x = small ? 0 : 143
  const left = small ? -96 : -229
  const top = small ? 170 : 36
  const width = small ? 344 : 410
  const h = small ? 44 : 65
  return (
    <>
      <g
        data-art=""
        transform={`translate(${left} ${small ? 40 : 109}) scale(${small ? 0.56 : 1})`}
      >
        <Database />
      </g>
      <Label
        x={left}
        y={small ? 119 : 231}
        text="App database"
        size={small ? 16 : 20}
        fill="var(--sky)"
      />
      <g
        data-art=""
        transform={`translate(${small ? 93 : left} ${small ? 40 : 342}) scale(${small ? 0.55 : 1.15})`}
      >
        <Vault />
      </g>
      <Label
        x={small ? 93 : left}
        y={small ? 119 : 456}
        text={small ? 'Key in vault' : 'Vault · key stays here'}
        size={small ? 16 : 17}
        fill="var(--apricot)"
      />
      <Arrow path={small ? 'M-96 147L-66 169' : 'M-146 161H-76'} reduced={reduced} />
      {!small && (
        <Text x={-113} y={139} size={17}>
          Copy
        </Text>
      )}
      <g id="request" transform={`translate(${x} ${top})`}>
        <Label x={0} y={21} text="Request draft" size={small ? 18 : 22} fill="var(--violet)" />
        {draft.rows.map(({ key, label, included }, i) => (
          <g
            key={key}
            data-row={key}
            data-included={included}
            transform={`translate(${-width / 2} ${55 + i * h})`}
          >
            <rect
              width={width}
              height={h - 8}
              rx="10"
              fill={included ? fieldColor[key] : 'var(--button)'}
              stroke="var(--ink)"
              strokeDasharray={included ? undefined : '6 5'}
              strokeWidth="2"
            />
            <g fill={included ? ink : 'var(--muted)'}>
              <Text x={16} y={h / 2 + 3} size={small ? 16 : 20} anchor="start">
                {label}
              </Text>
              <Text x={width - 16} y={h / 2 + 3} size={small ? 16 : 18} anchor="end">
                {included ? (i ? '✓ ' : '') + fields[key].summary : '– Left out'}
              </Text>
            </g>
          </g>
        ))}
        {!small && (
          <Text y={427} size={18}>
            {draft.ready ? 'Ready to send' : 'Held · add a question'}
          </Text>
        )}
      </g>
    </>
  )
}

function Inspector({ small, reduced, draft }: DraftProps) {
  const width = small ? 344 : 652
  const h = small ? 62 : 65
  const y = small ? 62 : 76
  return (
    <g id="request">
      <Label
        x={0}
        y={small ? 28 : 32}
        text="Request inspector"
        size={small ? 19 : 23}
        fill="var(--violet)"
      />
      {draft.rows.map(({ key, label, text, tokens, included }, i) => (
        <g
          key={key}
          data-row={key}
          data-included={included}
          transform={`translate(${-width / 2} ${y + i * h})`}
        >
          <rect
            width={width}
            height={h - 6}
            rx="9"
            stroke="var(--ink)"
            strokeWidth="1.8"
            strokeDasharray={included ? undefined : '6 5'}
            fill={included ? 'var(--neutral)' : 'var(--button)'}
          />
          <g fill={included ? ink : 'var(--muted)'}>
            {included && (
              <rect
                x="6"
                y="5"
                rx="6"
                width={small ? 111 : 132}
                height={small ? 22 : h - 16}
                fill={fieldColor[key]}
              />
            )}
            <Text x={small ? 15 : 19} y={small ? 22 : 36} size={small ? 16 : 18} anchor="start">
              {label}
            </Text>
            <Text x={small ? 15 : 154} y={small ? 48 : 36} size={small ? 16 : 20} anchor="start">
              {text || 'Omitted'}
            </Text>
            <Text x={width - 14} y={small ? 22 : 36} size={small ? 16 : 18} anchor="end">
              {tokens} tokens
            </Text>
          </g>
          {included && !reduced && (
            <animate attributeName="opacity" values=".65;1" dur=".2s" begin={i * 0.1 + 's'} />
          )}
        </g>
      ))}
      <Label
        x={0}
        y={small ? 411 : 448}
        text={draft.equation}
        size={small ? 16 : 23}
        padding={12}
        fill="var(--sky)"
      />
    </g>
  )
}

function Reply({ small, reduced, draft }: DraftProps) {
  const { ready, trace, outcome, zone, invite, tool } = draft
  const lines = [
    fields.rule.summary,
    ready ? 'Question · lunch' : 'Question missing',
    invite ? 'Start · ' + fields.invite.summary : 'Start missing',
    zone ? 'Offset · ' + fields.zone.summary : 'Offset missing',
    tool ? 'Tool · find event' : 'No tool offered',
  ]
  const dx = small ? 96 : 198
  const y = small ? 155 : 178
  const w = small ? 168 : 280
  return (
    <>
      <Label
        x={0}
        y={small ? 30 : 37}
        text={ready ? fields.question.text : 'No question selected'}
        fill="var(--sky)"
        size={small ? 19 : 23}
      />
      <g id="request" data-draft="" transform={`translate(${-dx} ${y})`} fill={ink}>
        <rect
          x={-w / 2}
          y="-86"
          width={w}
          height="172"
          rx="12"
          stroke={ink}
          strokeWidth="2"
          fill="url(#paper)"
        />
        {lines.map((line, i) => (
          <Text key={line} y={-58 + i * 32} size={small ? 15 : 21}>
            {line}
          </Text>
        ))}
      </g>
      <g
        data-art=""
        id="model"
        transform={`translate(${dx} ${y - 15}) scale(${small ? 0.76 : 1.15})`}
      >
        <Model locked={false} />
      </g>
      {!small &&
        (ready ? (
          <Arrow path="M-44 168H72" reduced={reduced} />
        ) : (
          <Label x={10} y={168} text="× Stop" fill="var(--apricot)" />
        ))}
      <Label
        x={dx}
        y={small ? 243 : 299}
        text="Model"
        size={small ? 16 : 21}
        fill="var(--violet)"
      />
      <Label
        x={0}
        y={small ? 304 : 353}
        text={!ready ? '× Stop · 0 tokens sent' : 'App → model · ' + trace.inputTokens + ' tokens'}
        size={small ? 18 : 22}
        fill={ready ? 'var(--sky)' : 'var(--apricot)'}
      />
      <g data-result={outcome} opacity={ready && !reduced ? 0 : 1}>
        <Label
          x={0}
          y={small ? 377 : 415}
          text={outcomes[outcome].result}
          size={small ? 17 : 23}
          fill={outcome === 'time' ? 'var(--mint)' : 'var(--apricot)'}
        />
        {ready && !reduced && (
          <animate
            attributeName="opacity"
            values="0;1"
            begin={small ? '0s' : '.85s'}
            dur=".2s"
            fill="freeze"
          />
        )}
        <Text y={small ? 438 : 478} size={small ? 16 : 19}>
          {outcome === 'time' ? '13:00 + 2 hours = 15:00' : 'No calendar reads'}
        </Text>
      </g>
    </>
  )
}

function Trace({ small, draft }: DraftProps) {
  const { trace } = draft
  const width = small ? 334 : 482
  const rows = [
    ['Template', trace.template],
    ['Model', trace.model],
    ['Status', trace.status],
    ['Input tokens', String(trace.inputTokens)],
  ]
  return (
    <g id="trace">
      <g transform={`translate(${-width / 2} ${small ? 28 : 40})`} stroke={ink} strokeWidth="2.4">
        <rect x="4" y="5" width={width} height="318" rx="13" fill={ink} />
        <rect width={width} height="318" rx="13" fill="url(#paper)" />
        <path d={`M0 64V13q0 -13 13 -13h${width - 26}q13 0 13 13v51Z`} fill="url(#sky)" />
        <g fill={ink} stroke="none">
          <Text x={width / 2} y={41} size={small ? 22 : 26}>
            Request trace
          </Text>
          {rows.map(([name, value], i) => (
            <g key={name} transform={`translate(0 ${106 + i * 60})`}>
              <Text x={22} y={0} anchor="start" size={small ? 18 : 21}>
                {name}
              </Text>
              <Text x={width - 22} y={0} anchor="end" size={small ? 18 : 22}>
                {value}
              </Text>
              {i < 3 && (
                <path
                  d={`M20 22H${width - 20}`}
                  stroke={ink}
                  strokeDasharray="4 6"
                  strokeWidth="1.5"
                />
              )}
            </g>
          ))}
        </g>
      </g>
      <Label
        x={0}
        y={small ? 406 : 429}
        text="No message text or secrets"
        size={small ? 17 : 21}
        fill="var(--mint)"
      />
    </g>
  )
}

function Check({ small }: Layout) {
  const width = small ? 336 : 484
  return (
    <g id="check">
      {[
        [
          '1 · Request sent',
          challenge.question,
          'Call · ' + challenge.invite,
          'Time zone · ' + challenge.sent,
        ],
        ['2 · Profile edited', 'Time zone · ' + challenge.edited],
      ].map(([heading, ...items], i) => (
        <g key={heading} transform={`translate(0 ${i ? 278 : 21})`} fill={ink}>
          <rect
            x={-width / 2}
            width={width}
            height={i ? 111 : 202}
            rx="13"
            fill="url(#paper)"
            stroke={ink}
            strokeWidth="2.4"
          />
          <path
            d={`M${-width / 2} 54V13q0 -13 13 -13h${width - 26}q13 0 13 13v41Z`}
            fill={i ? 'url(#butter)' : 'url(#sky)'}
            stroke={ink}
            strokeWidth="2.4"
          />
          <Text y={35} size={small ? 19 : 23}>
            {heading}
          </Text>
          {items.map((item, j) => (
            <Text key={item} y={92 + 44 * j} size={small ? 19 : 23}>
              {item}
            </Text>
          ))}
        </g>
      ))}
      <Arrow path="M0 233V266" reduced />
      <Text y={441} size={small ? 16 : 20}>
        No further messages or lookups
      </Text>
    </g>
  )
}

export function RequestDiagram({
  step,
  selected,
  small,
  reduced,
}: Layout & { step: Scene['step']; selected: Option[] }) {
  const props = { small, reduced, draft: assemble(selected) }
  return (
    <>
      <title id="picture-title">{step.heading}</title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <g
        transform={`translate(${small ? 185 : 380} 0)`}
        fill="var(--ink)"
        textAnchor="middle"
        fontWeight="750"
      >
        {step.key === 'overview' && <Overview {...props} />}
        {step.key === 'roles' && <Inputs {...props} />}
        {step.key === 'tools' && <Lookup {...props} />}
        {step.key === 'turns' && <Turns {...props} />}
        {step.key === 'predict' && <Prediction {...props} />}
        {step.key === 'sources' && <Sources {...props} />}
        {step.key === 'context' && <Comparison {...props} />}
        {step.key === 'build' && <Build {...props} />}
        {step.key === 'inspect' && <Inspector {...props} />}
        {step.key === 'reply' && <Reply {...props} />}
        {step.key === 'trace' && <Trace {...props} />}
        {step.key === 'check' && <Check {...props} />}
      </g>
    </>
  )
}
