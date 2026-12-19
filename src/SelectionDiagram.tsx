import { useRef } from 'react'
import {
  extraQueueMs,
  ceilingMs,
  compare,
  high,
  low,
  price,
  prompt,
  seconds,
  trials,
} from '../fixtures/L07'
import { Label, Model, Packet, Paint } from './Artwork'
import type { Scene } from './state'

type Layout = { small: boolean; reduced: boolean }
export type ChangeFloor = (value: number, replace: boolean) => void
const ink = '#27221f'
const { rows } = compare(low)

export function FloorControls({ value, onChange }: { value: number; onChange: ChangeFloor }) {
  const dragging = useRef(false)
  const moved = useRef(false)
  const endpoint = (n: number) => (
    <button
      className={value === n ? 'primary' : 'raised'}
      aria-pressed={value === n}
      onClick={() => onChange(n, false)}
    >
      {n}%
    </button>
  )
  return (
    <div className="floorControls" role="group" aria-label="Change the quality floor">
      {endpoint(low)}
      <label>
        Quality floor · {value}%
        <input
          type="range"
          min={low}
          max={high}
          step="1"
          value={value}
          aria-label="Quality floor"
          aria-valuetext={value + '% correct'}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            dragging.current = true
            moved.current = false
          }}
          onLostPointerCapture={() => {
            dragging.current = false
          }}
          onChange={(e) => {
            onChange(e.currentTarget.valueAsNumber, dragging.current && moved.current)
            moved.current = true
          }}
        />
      </label>
      {endpoint(high)}
    </div>
  )
}

// Keep the invitation and both models in place when revealing the first pair of replies.
function Invitation({ small, reduced, score }: Layout & { score: boolean }) {
  const dx = small ? 90 : 230
  const y = small ? 256 : 273
  return (
    <>
      <Label x={0} y={small ? 27 : 42} text={prompt} size={small ? 20 : 24} fill="var(--sky)" />
      <g
        id="app"
        data-art=""
        transform={small ? 'translate(0 113) scale(.8)' : 'translate(0 166) scale(1.18)'}
      >
        <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
          <ellipse
            cx="4"
            cy="57"
            rx="96"
            ry="12"
            fill="#604424"
            opacity=".23"
            filter="url(#shadow)"
            stroke="none"
          />
          <path d="M66 -48L81 -43L101 53H60Z" fill="url(#gold)" />
          <rect x="-89" y="-46" width="172" height="102" rx="10" fill="#dbba88" />
          <rect x="-89" y="-51" width="172" height="102" rx="10" fill="url(#paper)" />
          <path d="M-89 -16V-42Q-89 -51 -79 -51H73Q83 -51 83 -42V-16Z" fill="url(#gold)" />
          {[-64, 58].map((x) => (
            <g key={x}>
              <circle cx={x} cy="-38" r="6" fill={ink} />
              <rect x={x - 4} y="-62" width="8" height="28" rx="4" fill="url(#paper)" />
            </g>
          ))}
          <path d="M-19 18H7M-2 10L7 18L-2 26" fill="none" strokeLinecap="round" />
        </g>
        <g fill={ink} fontSize="21">
          <text x="-3" y="-26" fontSize="18">
            Lunch
          </text>
          <text x="-54" y="25">
            noon
          </text>
          <text x="44" y="25">
            1 pm
          </text>
        </g>
      </g>
      {rows.map(({ name, spendEuros }, i) => {
        const sign = i ? 1 : -1
        const x = sign * dx
        const path = small ? `M${sign * 43} 169L${x} 199` : `M${sign * 132} 153L${x} 205`
        return (
          <g id={name} key={name}>
            <path
              d={path}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="2.4"
              markerEnd="url(#direction)"
            />
            {!reduced && !score && <Packet path={path} order={0} color={0} />}
            <g data-art="" transform={`translate(${x} ${y}) scale(${small ? 0.78 : 1.02})`}>
              <Model locked={false} />
            </g>
            <Label
              x={x}
              y={small ? 353 : 401}
              fill="var(--violet)"
              size={small ? 17 : 21}
              text={score ? 'Model ' + name : `Model ${name} · €${spendEuros}`}
            />
            {score && (
              <g data-reply={name}>
                {!reduced && <animate attributeName="opacity" values="0;1" dur=".24s" />}
                <Label
                  x={x}
                  y={small ? 401 : 458}
                  text={i ? '1 pm · ✓ Hit' : 'noon · × Miss'}
                  fill={i ? 'var(--mint)' : 'var(--apricot)'}
                  padding={10}
                  size={small ? 17 : 21}
                />
              </g>
            )}
          </g>
        )
      })}
      {!score && (
        <text data-label="" y={small ? 407 : 462}>
          {trials} questions per model
        </text>
      )}
    </>
  )
}

function Trials({ small, reduced }: Layout) {
  const cell = small ? 15.5 : 22
  const top = small ? 86 : 92
  const bottom = top + cell * 10
  return (
    <g id="grader">
      <defs>
        <g id="hit">
          <rect width="17" height="17" rx="4" fill="url(#green)" stroke={ink} strokeWidth="1.2" />
          <path d="M4 8L7 11L13 5" stroke={ink} strokeWidth="2" fill="none" />
        </g>
        <g id="miss">
          <rect width="17" height="17" rx="4" fill="url(#butter)" stroke={ink} strokeWidth="1.2" />
          <path d="M5 5L12 12M12 5L5 12" stroke={ink} strokeWidth="2" fill="none" />
        </g>
      </defs>
      {rows.map(({ name, successes, percent, misses, leaks }, i) => (
        <g id={name} key={name} transform={`translate(${(i ? 1 : -1) * (small ? 90 : 164)} 0)`}>
          <Label
            x={0}
            y={top - 49}
            text={'Model ' + name}
            fill="var(--violet)"
            size={small ? 18 : 21}
          />
          <g data-art="" transform={`translate(${-5 * cell} ${top}) scale(${cell / 20})`}>
            {Array.from({ length: 10 }, (_, row) => (
              <g key={row} opacity={reduced ? 1 : 0.2} transform={`translate(0 ${row * 20})`}>
                {!reduced && (
                  <animate
                    attributeName="opacity"
                    from=".2"
                    to="1"
                    begin={row * 0.065 + 's'}
                    dur=".18s"
                    fill="freeze"
                  />
                )}
                {Array.from({ length: 10 }, (_, col) => (
                  <use
                    key={col}
                    x={col * 20}
                    href={row * 10 + col < successes ? '#hit' : '#miss'}
                  />
                ))}
              </g>
            ))}
          </g>
          <text data-label="" y={bottom + 34} fontSize={small ? 17 : 22}>
            {successes}/{trials} = {percent}%
          </text>
          <text data-label="" y={bottom + 68}>
            {misses} misses
          </text>
          <text data-label="" y={bottom + 101}>
            {leaks} leaks
          </text>
        </g>
      ))}
      <Label x={0} y={small ? 389 : 457} text="✓ Correct   × Wrong time" size={small ? 18 : 20} />
    </g>
  )
}

function Time({ small, reduced }: Layout) {
  const width = small ? 300 : 560
  const left = -width / 2
  const rank = left + 0.945 * width
  const strip = small ? 92 : 102
  return (
    <g id="clock">
      <text data-label="" y={small ? 28 : 36}>
        100 waits · shortest to longest
      </text>
      <g data-art="">
        {Array.from({ length: trials }, (_, i) => (
          <rect
            key={i}
            x={left + (i * width) / trials}
            y={strip - (i === 94 ? 29 : 14)}
            width={(width / trials) * 0.66}
            height={i === 94 ? 58 : 28}
            rx="1"
            fill={i === 94 ? 'var(--ink)' : i > 94 ? '#bd7733' : 'var(--line)'}
          />
        ))}
        <path d={`M${rank - 7} ${strip - 40}h14l-7 9Z`} fill="var(--ink)" />
      </g>
      <text data-label="" x={width / 2} y={strip + 54} textAnchor="end">
        95th wait = p95
      </text>
      {rows.map(({ name, p95Ms, spareMs }, i) => {
        const y = strip + (small ? 126 : 143) + (small ? 103 : 121) * i
        const length = (width * p95Ms) / ceilingMs
        return (
          <g key={name} id={name} transform={`translate(${left} ${y})`}>
            <text data-label="" y="-30" textAnchor="start">
              Model {name} · {seconds(p95Ms)}
            </text>
            <text data-label="" x={width} y="-30" textAnchor="end">
              {small ? `✓ ${seconds(spareMs)} left` : '✓ Within limit'}
            </text>
            <g data-art="">
              <rect
                y="-14"
                width={width}
                height="31"
                rx="7"
                stroke={ink}
                strokeWidth="2"
                fill="url(#paper)"
              />
              <rect
                data-p95={p95Ms}
                y="-14"
                width={length}
                height="31"
                rx="7"
                stroke={ink}
                strokeWidth="2"
                fill="url(#violet)"
              >
                {!reduced && (
                  <animate attributeName="width" from="0" to={length} dur={p95Ms + 'ms'} />
                )}
              </rect>
              <path d={`M${width} -21v46`} stroke="var(--ink)" strokeWidth="4" />
              <circle
                data-clock=""
                cx={length}
                cy="1"
                r="9"
                stroke={ink}
                strokeWidth="2.3"
                fill="var(--mint)"
              >
                {!reduced && <animate attributeName="cx" from="0" to={length} dur={p95Ms + 'ms'} />}
              </circle>
              {!small && (
                <text
                  data-spare={spareMs}
                  x={(length + width) / 2 + 3}
                  y="8"
                  fill={ink}
                  fontSize="17"
                >
                  {seconds(spareMs)} left
                </text>
              )}
            </g>
          </g>
        )
      })}
      <text data-label="" x={left} y={small ? 386 : 437} textAnchor="start">
        0 s
      </text>
      <text data-label="" x={width / 2} y={small ? 386 : 437} textAnchor="end">
        {seconds(ceilingMs)} limit
      </text>
    </g>
  )
}

function Bills({ small, reduced }: Layout) {
  const size = small ? 0.76 : 1.17
  const teeth = Array.from({ length: 11 }, () => 'l-10 8 -10 -8').join('')
  return (
    <g id="bill">
      {rows.map(({ name, successes, spendEuros, misses, cost }, i) => (
        <g
          key={name}
          id={name}
          transform={`translate(${(i ? 1 : -1) * (small ? 91 : 159)} ${small ? 39 : 30}) scale(${size})`}
          fill={ink}
          fontSize="21"
        >
          <path d={`M-110 0H110V304${teeth}Z`} fill="url(#paper)" stroke={ink} strokeWidth="2.6" />
          <path d="M-110 0H110V48H-110Z" fill="url(#lilac)" stroke={ink} strokeWidth="2.6" />
          <text data-label="" y="32" fontSize="24">
            Model {name}
          </text>
          <text data-label="" y="87">
            {trials} replies
          </text>
          <text data-label="" y="122">
            − {misses} wrong
          </text>
          <path
            d="M-94 146H94M-94 216H94"
            fill="none"
            stroke={ink}
            strokeWidth="1.7"
            strokeDasharray="5 5"
          />
          <text data-label="" y="191" fontSize="28">
            €{spendEuros} ÷ {successes}
          </text>
          <g data-price={name}>
            {!reduced && (
              <animate attributeName="opacity" values="0;0;1" keyTimes="0;.6;1" dur=".55s" />
            )}
            <text data-label="" y="254" fontSize="29">
              {price(cost)}
            </text>
            <text data-label="" y="285">
              per success
            </text>
          </g>
        </g>
      ))}
      <Label
        x={0}
        y={small ? 346 : 446}
        text="Full bill ÷ correct replies"
        size={small ? 18 : 21}
        fill="var(--sky)"
      />
    </g>
  )
}

// A dot plot lets the floor cross a score without changing the length of a bar.
// The dashed rule stays behind each marker, including the exact 88% tie.
function Choice({ small, reduced, floorPercent }: Layout & { floorPercent: number }) {
  const width = small ? 300 : 578
  const x = (n: number) => (width * (n - 90)) / 20
  const marker = x(floorPercent)
  const { rows, best } = compare(floorPercent)
  const first = small ? 114 : 129
  const second = small ? 220 : 263
  return (
    <g id="choice">
      {[80, 85, 90, 95, 100].map((n) => (
        <text data-label="" key={n} x={x(n)} y={second + 42}>
          {n}%
        </text>
      ))}
      <g data-floor={floorPercent}>
        <path
          data-rule=""
          d={`M${marker} ${first - 18}V${second + 18}`}
          stroke="var(--ink)"
          strokeWidth="3"
          strokeDasharray="6 4"
        />
        <Label
          x={marker}
          y={(first + second) / 2}
          text={`Floor ${floorPercent}%`}
          fill="var(--apricot)"
          size={small ? 17 : 21}
        />
        {!reduced && <animate attributeName="opacity" values=".6;1" dur=".2s" />}
      </g>
      {rows.map(({ name, percent, margin, eligible, cost, p95Ms }, i) => (
        <g key={name} id={name} transform={`translate(0 ${i ? second : first})`}>
          <g data-art="">
            <path d={`M${x(80)} 0H${x(100)}`} stroke="var(--ink)" strokeWidth="2" />
            {Array.from({ length: 21 }, (_, k) => (
              <path
                key={k}
                d={`M${x(80 + k)} -${k % 5 ? 4 : 9}v${k % 5 ? 8 : 18}`}
                stroke="var(--ink)"
                strokeWidth="2"
              />
            ))}
            <circle
              data-score={percent}
              cx={x(percent)}
              r={small ? 12 : 15}
              fill="url(#violet)"
              stroke={ink}
              strokeWidth="2"
            />
            <circle cx={x(percent)} r="4" fill={ink} />
          </g>
          <g transform={`translate(0 ${i ? 84 : -80})`}>
            <text data-label="" x={x(80)} y="6" textAnchor="start" fontSize={small ? 18 : 23}>
              {name} · {percent}% correct
            </text>
            <text data-label="" x={x(80)} y="46" textAnchor="start" fontWeight="600">
              {price(cost)} / success · {seconds(p95Ms)} p95
            </text>
            <g data-eligible={eligible} data-margin={margin}>
              <Label
                x={x(100) - (small ? 59 : 81)}
                y={0}
                size={small ? 16 : 20}
                padding={10}
                text={
                  margin === 0
                    ? '✓ At floor'
                    : eligible
                      ? `✓ ${margin} above`
                      : `× ${-margin} short`
                }
                fill={eligible ? 'var(--mint)' : 'var(--apricot)'}
              />
            </g>
          </g>
        </g>
      ))}
      <g data-choice={best.name}>
        <Label
          x={0}
          y={small ? 398 : 451}
          size={small ? 17 : 21}
          fill="var(--mint)"
          text={`Choose ${best.name} · ${price(best.cost)} / success`}
        />
      </g>
    </g>
  )
}

function Check({ small, reduced }: Layout) {
  const dx = small ? 88 : 164
  return (
    <g id="check">
      <Label
        x={0}
        y={small ? 35 : 49}
        text={`${trials} cases each · Add ${seconds(extraQueueMs)}`}
        size={small ? 20 : 23}
        fill="var(--sky)"
      />
      {rows.map(({ name, successes, spendEuros, leaks, p95Ms }, i) => (
        <g id={name} key={name} transform={`translate(${i ? dx : -dx} ${small ? 82 : 115})`}>
          <g
            data-art=""
            transform={small ? 'translate(0 41) scale(.67)' : 'translate(0 39) scale(.88)'}
          >
            <Model locked={false} />
          </g>
          <Label
            x={0}
            y={small ? 137 : 152}
            text={`Model ${name}`}
            fill="var(--violet)"
            size={small ? 18 : 21}
          />
          <g fontSize={small ? 18 : 21}>
            {!reduced && <animate attributeName="opacity" from=".35" to="1" dur=".22s" />}
            <text data-label="" y="201">
              {successes} correct
            </text>
            <text data-label="" y="239">
              {seconds(p95Ms)} p95
            </text>
            <text data-label="" y="277">
              €{spendEuros} total
            </text>
            <text data-label="" y="315">
              {leaks} leaks
            </text>
          </g>
        </g>
      ))}
    </g>
  )
}

export function SelectionDiagram({
  step,
  floorPercent,
  small,
  reduced,
}: Layout & {
  step: Pick<Scene['step'], 'key' | 'heading' | 'transcript'>
  floorPercent: number
}) {
  const layout = { small, reduced }
  return (
    <>
      <title id="picture-title">{step.heading}</title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <g
        transform={`translate(${small ? 185 : 380} 0)`}
        fill="var(--ink)"
        textAnchor="middle"
        fontSize={small ? 16 : 20}
        fontWeight="750"
      >
        {step.key === 'predict' || step.key === 'case' ? (
          <Invitation {...layout} score={step.key === 'case'} />
        ) : step.key === 'trials' ? (
          <Trials {...layout} />
        ) : step.key === 'time' ? (
          <Time {...layout} />
        ) : step.key === 'cost' ? (
          <Bills {...layout} />
        ) : step.key === 'choose' ? (
          <Choice {...layout} floorPercent={floorPercent} />
        ) : (
          <Check {...layout} />
        )}
      </g>
    </>
  )
}
