import {
  distribution,
  checkDraw,
  percent,
  policies,
  prefix,
  prompt,
  runId,
  scoreLabel,
  temperatures,
  tick,
  type Distribution,
  type Policy,
  type lesson,
} from '../fixtures/L04'
import { Label, Paint } from './Artwork'
import { Cafe, Park, Pier } from './PlaceArt'
import type { Scene } from './state'

type Settings = (typeof lesson.variants)[number]['settings']
type Token = Distribution['tokens'][number]
const ink = '#27221f'
const places = [
  { Art: Park, face: 'url(#green)', side: '#70aa79', fill: '#b7df95' },
  { Art: Cafe, face: 'url(#butter)', side: 'url(#gold)', fill: '#ffcb79' },
  { Art: Pier, face: 'url(#sky)', side: 'url(#blue)', fill: '#a4d3ff' },
]

export function DistributionControls({
  scene,
  go,
}: {
  scene: Scene
  go: (index: number, variant: string) => void
}) {
  const { step, variant, index } = scene
  if (!('settings' in variant) || !['decode', 'temperature'].includes(step.key)) return null
  const { policy, temperature } = variant.settings
  const tune = step.key === 'temperature'
  return (
    <div
      className={'tokenSwitch distributionControls ' + step.key}
      role="group"
      aria-label={tune ? 'Temperature' : 'Decoding rule'}
    >
      {tune && <b>Temperature</b>}
      {tune
        ? temperatures.map((t) => (
            <button
              key={t}
              className={temperature === t ? 'primary' : 'raised'}
              aria-pressed={temperature === t}
              onClick={() => go(index, runId(policy, t))}
            >
              {t}
            </button>
          ))
        : policies.map((rule) => (
            <button
              key={rule}
              className={policy === rule ? 'primary' : 'raised'}
              aria-pressed={policy === rule}
              onClick={() => go(index, runId(rule, temperature))}
            >
              {rule === 'sample' ? 'Sampling' : 'Greedy'}
            </button>
          ))}
    </div>
  )
}

// Use matching symbols as well as colours on the token tiles and the cumulative scale.
function SymbolMark({ index, x }: { index: number; x: number }) {
  return (
    <path
      d={['M-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M0 -9L9 0L0 9L-9 0Z', 'M0 -8L8 7H-8Z'][index]}
      transform={`translate(${x} 0)`}
      fill="#fffaf0"
      stroke={ink}
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
  )
}

function Tile({
  token,
  index,
  active,
  small,
}: {
  token: Token
  index: number
  active: boolean
  small: boolean
}) {
  const w = small ? 102 : 144
  const { face, side } = places[index]
  return (
    <g data-tile={token.id} stroke={ink} strokeWidth="2.3">
      <rect x={-w / 2} y="-18" width={w} height="48" rx="11" fill={side} />
      <rect x={-w / 2} y="-24" width={w} height="48" rx="11" fill={face} />
      {active && <rect x={-w / 2 + 5} y="-19" width={w - 10} height="38" rx="7" fill="none" />}
      <SymbolMark index={index} x={small ? -30 : -43} />
      <text
        x={small ? 12 : 14}
        y="7"
        stroke="none"
        fill={ink}
        fontSize={small ? 20 : 24}
        fontWeight="800"
      >
        {token.word}
      </text>
    </g>
  )
}

function Share({
  token,
  index,
  y,
  small,
  animate,
}: {
  token: Token
  index: number
  y: number
  small: boolean
  animate: boolean
}) {
  const w = small ? 102 : 172
  const length = token.probability * w
  return (
    <g data-share={token.id} transform={`translate(0 ${y})`}>
      <g transform={`translate(${-w / 2} 0)`}>
        <rect width={w} height="17" rx="4" fill="url(#paper)" />
        <rect width={length} height="17" rx={Math.min(4, length / 2)} fill={places[index].fill}>
          {animate && (
            <animateTransform
              attributeName="transform"
              type="scale"
              from="0 1"
              to="1 1"
              dur=".22s"
            />
          )}
        </rect>
        <path d={`M${length} 0v17`} stroke={ink} strokeWidth="2" />
        <rect width={w} height="17" rx="4" fill="none" stroke={ink} strokeWidth="2" />
      </g>
      <text y="47" fontSize={small ? 21 : 24} fontWeight="800">
        {percent(token.probability)}
      </text>
    </g>
  )
}

// Ten equally likely tickets make the shares tangible before we introduce a random draw.
function Tickets({ d, small }: { d: Distribution; small: boolean }) {
  const pitch = small ? 34 : 58
  const tickets = d.tokens.flatMap((token, i) => Array<number>(token.weight).fill(i))
  return (
    <g transform={`translate(0 ${small ? 380 : 440})`}>
      <text data-label="" y={small ? -34 : -47}>
        {d.total} equally likely tickets
      </text>
      {tickets.map((place, i) => (
        <g
          key={i}
          data-ticket={d.tokens[place].id}
          transform={`translate(${(i - (tickets.length - 1) / 2) * pitch} 0) scale(${small ? 0.84 : 1.25})`}
        >
          <path
            d="M-14 -22H14Q17 -22 17 -19V-10A4 4 0 0 0 17 -2V19Q17 22 14 22H-14Q-17 22 -17 19V-2A4 4 0 0 0 -17 -10V-19Q-17 -22 -14 -22Z"
            fill={places[place].fill}
            stroke={ink}
            strokeWidth="2"
          />
          <path d="M-11 -6H11" stroke={ink} strokeDasharray="3 3" strokeWidth="1.5" />
          <g transform="translate(0 8)">
            <SymbolMark index={place} x={0} />
          </g>
        </g>
      ))}
    </g>
  )
}

function Scale({
  d,
  small,
  ignored,
  animate,
}: {
  d: Distribution
  small: boolean
  ignored: boolean
  animate: boolean
}) {
  const width = small ? 302 : 600
  const pin = width * d.draw
  return (
    <g id="distribution" transform={`translate(${-width / 2} ${small ? 308 : 353})`}>
      <g stroke={ink} strokeWidth="2">
        {d.tokens.map((token, i) => {
          const length = width * token.probability
          const offset = pin - width * token.start
          const mark = Math.abs(offset - length / 2) < 17 ? length * 0.72 : length / 2
          return (
            <g
              key={token.id}
              data-range={token.id}
              transform={`translate(${width * token.start} 0)`}
            >
              <rect y="-16" width={length} height="32" fill={places[i].fill} />
              {length >= 25 && <SymbolMark index={i} x={mark} />}
            </g>
          )
        })}
      </g>
      <g fontSize={small ? 17 : 19} fontWeight="750">
        <text x="-17" y="6">
          0
        </text>
        <text x={width + 17} y="6">
          1
        </text>
        {d.tokens.slice(0, -1).map((token) => (
          <g key={token.id} transform={`translate(${token.end * width} 0)`}>
            <path d="M0 17v9" stroke="var(--read)" strokeWidth="2" />
            <text data-tick="" y="46">
              {tick(token.end)}
            </text>
          </g>
        ))}
      </g>
      <g transform={`translate(${pin} 0)`} data-draw={d.draw}>
        <path
          d="M0 -35V-16"
          stroke="var(--read)"
          strokeWidth="2.5"
          strokeDasharray={ignored ? '4 4' : undefined}
        />
        <path
          d="M0 -16V16"
          stroke={ink}
          strokeWidth="2.5"
          strokeDasharray={ignored ? '4 4' : undefined}
        />
        {!ignored && (
          <circle cy="-16" r="7" fill="#fc7861" stroke={ink} strokeWidth="2.5">
            {animate && <animateMotion path="M0 -20V0" dur=".7s" />}
          </circle>
        )}
        <Label
          x={0}
          y={-55}
          text={ignored ? d.draw + ' unused' : 'Draw ' + d.draw}
          size={small ? 17 : 18}
          fill={ignored ? 'var(--neutral)' : '#ffd6ca'}
        />
      </g>
    </g>
  )
}

function Results({
  d,
  policy,
  small,
  check,
}: {
  d: Distribution
  policy?: Policy
  small: boolean
  check: boolean
}) {
  if (policy)
    return (
      <g data-output={policy}>
        <Label
          x={0}
          y={small ? 394 : 451}
          text={(policy === 'sample' ? 'Sample' : 'Greedy') + ' → ' + prefix + ' ' + d[policy].word}
          fill="var(--mint)"
          size={small ? 18 : 21}
        />
      </g>
    )
  return (
    <>
      {policies.map((rule, i) => (
        <g key={rule} data-rule={rule}>
          <Label
            x={(i ? 1 : -1) * (small ? 89 : 133)}
            y={small ? 394 : 451}
            text={(i ? 'Greedy' : 'Sample') + ' → ' + (check ? '?' : d[rule].word)}
            size={small ? 16 : 20}
            fill={check ? 'var(--neutral)' : 'var(--mint)'}
          />
        </g>
      ))}
    </>
  )
}

export function DistributionDiagram({
  step,
  settings,
  small,
  reduced,
  replay,
}: {
  step: Scene['step']
  settings: Settings
  small: boolean
  reduced: boolean
  replay: boolean
}) {
  const { key } = step
  const predict = key === 'predict'
  const scores = key === 'scores'
  const softmax = key === 'softmax'
  const decode = key === 'decode'
  const tune = key === 'temperature'
  const check = key === 'check'
  const d = distribution(tune ? settings.temperature : 1, check ? checkDraw : settings.draw)
  const { policy } = settings
  const spacing = small ? 119 : 222
  const waitForDraw = decode && policy === 'sample'
  const layout = predict ? 'opening' : scores || check ? 'prompt' : softmax ? 'math' : 'scale'
  const [artY, scale, tileY] = {
    opening: small ? [286, 0.58, 372] : [306, 1.08, 416],
    prompt: small ? [136, 0.58, 209] : [176, 0.99, 279],
    math: small ? [77, 0.58, 156] : [98, 0.87, 192],
    scale: small ? [60, 0.54, 127] : [86, 0.8, 173],
  }[layout]
  return (
    <>
      <title id="picture-title">{step.heading} · Three possible next tokens</title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <g
        transform={`translate(${small ? 185 : 380} 0)`}
        textAnchor="middle"
        fill="var(--read)"
        fontSize={small ? 18 : 21}
        fontWeight="700"
      >
        {predict && (
          <g id="prompt">
            <Label x={0} y={53} text={prompt} size={small ? 21 : 24} />
            <path d="M0 83V113" stroke="var(--ink)" strokeWidth="2.3" markerEnd="url(#direction)" />
            <path
              d={`M0 174V188H${-spacing}v17M0 188H${spacing}v17M0 188v10`}
              fill="none"
              stroke="var(--muted)"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
          </g>
        )}
        {(predict || scores || check) && (
          <g id="prefix">
            <Label
              x={0}
              y={predict ? 145 : 37}
              text={prefix + ' …'}
              fill="var(--violet)"
              size={22}
            />
          </g>
        )}
        {d.tokens.map((t, i) => {
          const { Art } = places[i]
          return (
            <g key={t.id} id={t.id} transform={`translate(${(i - 1) * spacing} 0)`}>
              <g transform={`translate(0 ${artY}) scale(${scale})`} data-art="">
                <Art />
              </g>
              <g transform={`translate(0 ${tileY})`}>
                <Tile token={t} index={i} active={decode && d[policy] === t} small={small} />
                {predict && !reduced && (
                  <animate attributeName="opacity" values=".4;1" dur=".24s" />
                )}
              </g>
              {scores && (
                <g transform={`translate(0 ${tileY + 91})`} data-score={t.id}>
                  <path
                    d="M0 -49V-28"
                    stroke="var(--ink)"
                    strokeWidth="2"
                    markerEnd="url(#direction)"
                  />
                  <Label x={0} y={0} text={scoreLabel(t.logit)} size={small ? 18 : 22} />
                  {!reduced && <animate attributeName="opacity" values=".3;1" dur=".24s" />}
                </g>
              )}
              {softmax && (
                <text
                  y={tileY + 70}
                  fontSize={small ? 15 : 18}
                  data-label=""
                  data-conversion={t.id}
                >
                  {scoreLabel(t.logit) + ' → ' + t.weight}
                </text>
              )}
              {!(predict || scores) && (
                <Share
                  token={t}
                  index={i}
                  y={tileY + (softmax ? 92 : 52)}
                  small={small}
                  animate={!reduced && (softmax || replay)}
                />
              )}
            </g>
          )
        })}
        {softmax && <Tickets d={d} small={small} />}
        {(decode || tune) && (
          <Scale
            d={d}
            small={small}
            ignored={decode && policy === 'greedy'}
            animate={!reduced && (decode || replay)}
          />
        )}
        {check && (
          <Label
            x={0}
            y={small ? 344 : 407}
            text={'Draw ' + tick(d.draw)}
            fill="#ffd6ca"
            size={18}
          />
        )}
        {(decode || tune || check) && (
          <g id="results">
            <Results d={d} policy={decode ? policy : undefined} small={small} check={check} />
            {!reduced && (
              <animate
                attributeName="opacity"
                values={waitForDraw ? '0;0;1' : '.4;1'}
                keyTimes={waitForDraw ? '0;.76;1' : undefined}
                dur={waitForDraw ? '.92s' : '.22s'}
              />
            )}
          </g>
        )}
      </g>
    </>
  )
}
