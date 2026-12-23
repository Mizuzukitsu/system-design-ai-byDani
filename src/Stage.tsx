import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AttentionDiagram } from './AttentionDiagram'
import { DistributionControls, DistributionDiagram } from './DistributionDiagram'
import { ReplyControls, ReplyDiagram } from './ReplyDiagram'
import { TimingControls, TimingDiagram } from './TimingDiagram'
import { FloorControls, SelectionDiagram, type ChangeFloor } from './SelectionDiagram'
import { RequestControls, RequestDiagram } from './RequestDiagram'
import { TokenDiagram } from './TokenDiagram'
import { metricValue, type Scene } from './state'
import { Model, Paint, Packet, Profile, Tray } from './Artwork'
import { Icon } from './Icons'
import { answerA, promptA, promptB, withName, withoutName } from '../fixtures/L01'

export function useMedia(query: string) {
  const [matches, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => set(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

function Capsule({
  x,
  y,
  label,
  tone = 'neutral',
  bubble = false,
  small = false,
}: {
  x: number
  y: number
  label: string
  tone?: string
  bubble?: boolean
  small?: boolean
}) {
  const font = small ? 13 : 16
  const w = Math.ceil(label.length * font * 0.61) + (small ? 19 : 31)
  const h = small ? 27 : 33
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <rect x={-w / 2 + 1} y={2 - h / 2} width={w} height={h} rx={bubble ? 9 : 17} fill="#27221f" />
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={bubble ? 9 : 17}
        fill={'var(--' + tone + ')'}
        stroke="#27221f"
        strokeWidth="2"
      />
      {bubble && (
        <path
          d={'M-8 ' + (h / 2 - 1) + 'l8 9 8 -9'}
          fill={'var(--' + tone + ')'}
          stroke="#27221f"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      <text textAnchor="middle" y={font * 0.35} fontSize={font} fontWeight="750" fill="#241f1c">
        {label}
      </text>
    </g>
  )
}
type Props = {
  scene: Scene
  go: (i: number, variant?: string) => void
  reduced: boolean
  onText: () => void
  onFloorChange: ChangeFloor
}
export function Stage({ scene: current, go, reduced, onText, onFloorChange }: Props) {
  const { step, index, id, variant } = current
  const tokens = id === 'L02'
  const attention = id === 'L03'
  const decoding = 'settings' in variant
  const reply = 'frame' in step
  const timing = 'timing' in variant
  const selection = 'floorPercent' in variant
  const request = 'selected' in variant
  const recovering = reply && step.key === 'recover'
  const mask = attention && step.key === 'mask'
  const reading = mask || (attention && step.key === 'check')
  const word = Number(variant.id)
  const last = word === current.data.lesson.variants.length
  const [vectors, setVectors] = useState(false)
  useLayoutEffect(() => setVectors(false), [mask])
  const transcript =
    mask && vectors
      ? step.transcript + ' ' + step.events.map((event) => event.payload).join('. ')
      : step.transcript
  const metricIcons = {
    L01: ['chat', 'lock', 'user'],
    L02: ['keyboard', 'doc', 'grid'],
    L03: ['grid', 'target', 'lock'],
    L04: ['settings', 'target', 'grid'],
    L05: ['grid', 'chat'],
    L06: ['clock', 'clock'],
    C01: ['doc', step.metrics[1]?.unit === 'runs' ? 'settings' : 'grid'],
    L07: ['target', step.metrics[1]?.unit === 'ms' ? 'clock' : 'target'],
  } as const
  const small = useMedia('(max-width: 560px)')
  const svg = useRef<SVGSVGElement>(null)
  const [paused, setPaused] = useState(false)
  const [replay, setReplay] = useState(0)
  useLayoutEffect(() => setReplay(0), [step])
  const scene = [id, step.key, variant.id].join(':')
  const compact =
    request ||
    selection ||
    timing ||
    decoding ||
    reply ||
    tokens ||
    (attention ? step.key !== 'attend' && step.key !== 'match' && !(mask && vectors) : index < 3)
  const wordView = reading && !(mask && vectors)
  const portraitHeight =
    recovering || wordView
      ? 360
      : decoding || reply || timing || selection
        ? 426
        : compact
          ? 460
          : 540
  const run = () => setReplay((n) => n + 1)
  // Rewind after the reveal delays have been applied to the new SVG elements.
  useLayoutEffect(() => {
    setPaused(false)
    svg.current?.setCurrentTime(0)
  }, [scene, reduced, small, vectors, replay])
  useLayoutEffect(() => {
    const sync = () => {
      if (paused || document.hidden) svg.current?.pauseAnimations()
      else svg.current?.unpauseAnimations()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [scene, paused, replay])

  return (
    <figure
      className="stage"
      data-reduced={reduced}
      data-scene={current.data.lesson.scene}
      tabIndex={0}
      aria-label="Interactive diagram"
      onKeyDown={(e) => {
        if (e.currentTarget !== e.target || e.metaKey || e.ctrlKey || e.altKey) return
        if (e.key.toLowerCase() === 'r') run()
        if (e.key === ' ' && !reduced) {
          e.preventDefault()
          setPaused((p) => !p)
        }
      }}
    >
      <div className="tools">
        <div className="metrics">
          {'diagramTitle' in step && <strong className="diagramTitle">{step.diagramTitle}</strong>}
          {step.metrics.slice(0, id === 'L01' && index < 2 ? 2 : 3).map((m, i) => (
            <div className="metric" key={m.name}>
              <span>
                <Icon
                  name={timing && m.unit !== 'ms' && m.unit !== 's' ? 'grid' : metricIcons[id][i]}
                  size={13}
                />
                {m.name}
              </span>
              <strong>
                {metricValue(m)}
                {id === 'L01' && step.key !== 'check' && !i && <small> / 2</small>}
              </strong>
            </div>
          ))}
        </div>
        <div className="playback">
          <button className="raised" onClick={run} aria-label="Replay" title="Replay">
            <Icon name="replay" />
            <span>Replay</span>
          </button>
          {!reduced && (
            <button
              className="raised"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume' : 'Pause'}
              title={paused ? 'Resume' : 'Pause'}
            >
              <Icon name={paused ? 'play' : 'pause'} />
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
        </div>
      </div>
      <div
        className={
          wordView || recovering ? 'drawing reading' : compact ? 'drawing short' : 'drawing'
        }
      >
        <svg
          key={attention ? step.key : scene}
          ref={svg}
          role={
            id === 'L01' || decoding || reply || timing || selection || request ? 'img' : 'group'
          }
          aria-labelledby="picture-title"
          aria-describedby="description"
          viewBox={small ? '0 0 370 ' + portraitHeight : '0 0 760 490'}
        >
          {request ? (
            <RequestDiagram
              step={step}
              selected={variant.selected}
              small={small}
              reduced={reduced}
            />
          ) : selection ? (
            <SelectionDiagram
              step={step}
              floorPercent={variant.floorPercent}
              small={small}
              reduced={reduced}
            />
          ) : timing ? (
            <TimingDiagram
              step={step}
              timing={variant.timing}
              selectionId={variant.id}
              small={small}
              reduced={reduced}
            />
          ) : reply ? (
            <ReplyDiagram step={step} small={small} reduced={reduced} />
          ) : decoding ? (
            <DistributionDiagram
              step={step}
              settings={variant.settings}
              small={small}
              reduced={reduced}
              replay={replay > 0}
            />
          ) : attention ? (
            <AttentionDiagram
              vectors={mask && vectors}
              replay={replay > 0}
              scene={current}
              small={small}
              reduced={reduced}
              select={(position) => {
                if (step.key === 'predict') {
                  svg.current?.closest('figure')?.focus({ preventScroll: true })
                  go(index + 1)
                } else go(index, String(position))
              }}
            />
          ) : tokens ? (
            <TokenDiagram
              scene={current}
              small={small}
              reduced={reduced}
              join={() => {
                svg.current?.closest('figure')?.focus({ preventScroll: true })
                go(index + 1)
              }}
            />
          ) : (
            <Weights scene={current} small={small} reduced={reduced} />
          )}
        </svg>
      </div>
      {request && <RequestControls scene={current} go={go} />}
      {decoding && <DistributionControls scene={current} go={go} />}
      {reply && <ReplyControls scene={current} go={go} replay={run} />}
      {timing && <TimingControls scene={current} go={go} replay={run} />}
      {selection && step.key === 'choose' && (
        <FloorControls value={variant.floorPercent} onChange={onFloorChange} />
      )}
      {reading && (
        <div className="wordControls" role="group" aria-label="Read word by word">
          <button
            className="raised"
            disabled={word === 1}
            onClick={() => go(index, String(word - 1))}
          >
            <Icon name="arrow" turn={180} />
            Previous word
          </button>
          <button
            className={last ? 'raised' : 'primary'}
            onClick={() => go(index, String(last ? 1 : word + 1))}
          >
            {last ? 'Start over' : 'Reveal next word'}
            <Icon name={last ? 'replay' : 'arrow'} />
          </button>
        </div>
      )}
      {id === 'L01' && small && index >= 1 && index <= 3 && (
        <strong className="sequence">{sequence(current)}</strong>
      )}
      <figcaption>
        {id === 'L01' && step.key === 'check' ? (
          <span className="spaceKey">New chat</span>
        ) : timing && ['queue', 'prefill', 'decode', 'reply'].includes(step.key) ? (
          <span className="spaceKey">Slowed replay</span>
        ) : request && index < 4 ? (
          <span className="spaceKey">Concept</span>
        ) : recovering || timing || selection || request ? (
          <span className="spaceKey">Simulation</span>
        ) : decoding || (reply && ['predict', 'check'].includes(step.key)) ? (
          <span className="spaceKey">Toy model</span>
        ) : mask ? (
          <button
            className="vectorToggle"
            aria-pressed={vectors}
            onClick={() => {
              setReplay(0)
              setVectors(!vectors)
            }}
          >
            <Icon name="grid" />
            {vectors ? 'Hide vectors' : 'Show vectors'}
          </button>
        ) : attention && (step.key === 'match' || step.key === 'score') ? (
          <span className="spaceKey">{step.key === 'match' ? 'One head' : 'Toy scores'}</span>
        ) : attention ? (
          <span className="spaceKey">
            <svg
              aria-hidden="true"
              width="17"
              height="15"
              viewBox="0 0 17 15"
              stroke="currentColor"
              fill="none"
              strokeWidth="1.5"
            >
              <rect x="1" y="1" width="15" height="13" rx="3" />
              <rect x="4" y="4" width="9" height="7" rx="1" />
            </svg>
            Selected
          </span>
        ) : tokens || reply ? (
          <span className="spaceKey">
            <svg aria-hidden="true" width="17" height="14" viewBox="0 0 17 14">
              <path d="M2 5V11H15V5" stroke="currentColor" fill="none" strokeWidth="2" />
            </svg>{' '}
            Space
          </span>
        ) : (
          <div className="legend">
            <span>Request</span>
            <span>Reply</span>
            <span>Profile</span>
          </div>
        )}
        <button
          className="jumpGuide"
          onClick={() => {
            const guide = document.getElementById('guide')
            guide?.focus({ preventScroll: true })
            guide?.scrollIntoView({ block: 'start' })
          }}
        >
          {step.key === 'check' && (!reading || last)
            ? 'Answer'
            : step.key === 'predict'
              ? 'Predict'
              : 'Guide'}
          <Icon name="arrow" turn={90} />
        </button>
        <button onClick={onText}>
          <Icon name="list" />
          Transcript
        </button>
      </figcaption>
      {reduced && replay > 0 && (
        <div className="staticReplay">
          Replay {replay} · {transcript}
        </div>
      )}
      <span className="sr" role="status">
        {replay ? 'Replay ' + replay + '. ' : ''}
        {step.heading}.{' '}
        {request
          ? step.key === 'reply'
            ? step.events.at(-1)?.payload
            : step.metrics.map((m) => m.name + ' ' + metricValue(m)).join('. ')
          : selection && step.key === 'choose'
            ? step.events[0].payload
            : transcript}
      </span>
    </figure>
  )
}

function sequence({ step, index }: Scene) {
  return step.metrics[2].value
    ? '1 Copy name · 2 Ask · 3 Reply'
    : index === 1
      ? '1 Send · 2 Reply'
      : '1 Ask · 2 Reply'
}

function Weights({ scene, small, reduced }: { scene: Scene; small: boolean; reduced: boolean }) {
  const { step, index } = scene
  const [requests, updates, names] = step.metrics.map((m) => m.value)
  const profile = names === 1
  const cx = small ? 185 : 380
  if (step.key === 'check')
    return (
      <>
        <title id="picture-title">A reply after a nickname change</title>
        <desc id="description">{step.transcript}</desc>
        <Paint />
        <Capsule x={cx} y={60} label="Nickname edited · Jo → Sam" tone="sky" />
        <g transform={`translate(${cx} 210)`}>
          <Tray blue={false} filled />
        </g>
        <Capsule x={cx} y={315} label="New chat · What’s my nickname?" small={small} />
        <Capsule x={cx} y={386} label={withName} bubble tone="apricot" />
      </>
    )
  const y = small ? 316 : 313
  const x = small ? 88 : 138
  const routes = small
    ? {
        a: ['143 283', '164 254', '164 211'],
        b: ['213 283', '184 254', '184 211'],
        profile: ['185 432', '185 354', '204 344'],
      }
    : {
        a: ['212 270', '302 204'],
        b: ['548 270', '458 204'],
        profile: ['424 362', '519 341'],
      }
  const moving = index >= 1 && index <= 3
  const paths = moving
    ? step.events.map((e) => {
        const incoming = e.actor !== 'model'
        const route = routes[(incoming ? e.actor : e.target) as keyof typeof routes]
        return {
          path: 'M' + (incoming ? route : [...route].reverse()).join('L'),
          color: incoming ? (e.actor === 'profile' ? 2 : 0) : 1,
        }
      })
    : []
  return (
    <>
      <title id="picture-title">Two requests to one language model</title>
      <desc id="description">
        {step.transcript} Weight updates so far: {updates}.
      </desc>
      {(['a', 'b', 'profile'] as const).map((id, i) => {
        if (i === 2 && !profile) return null
        const active = i === 2 || (requests > i && (index > 1 ? i === 1 : true))
        const line = routes[id]
        return (
          <path
            key={id}
            fill="none"
            d={'M' + line.join('L')}
            stroke="var(--ink)"
            opacity={active ? 1 : 0.52}
            strokeWidth={active ? 2.3 : 2}
            strokeDasharray={active ? undefined : '6 6'}
            markerEnd="url(#direction)"
            markerStart={active && i < 2 ? 'url(#direction)' : undefined}
          />
        )
      })}
      <Paint />
      <g
        id="model"
        transform={
          'translate(' + cx + ' ' + (small ? 98 : 115) + ') scale(' + (small ? 0.83 : 1.04) + ')'
        }
      >
        <Model />
      </g>
      <Capsule x={cx} y={25} label="Language model" tone="violet" />
      <Capsule x={cx} y={small ? 185 : 239} label="Fixed weights" small={small} />
      {(['a', 'b'] as const).map((id, i) => {
        const center = i ? 2 * cx - x : x
        const filled = requests > i
        const tone = i ? 'apricot' : 'sky'
        return (
          <g key={id} id={id}>
            <g
              transform={'translate(' + center + ' ' + y + ') scale(' + (small ? 0.73 : 0.97) + ')'}
            >
              <Tray blue={!i} filled={filled} />
            </g>
            <Capsule
              x={small ? (i ? 282 : 76) : center}
              y={small ? 233 : 204}
              label={i ? promptB : promptA}
              bubble
              small={small}
            />
            <Capsule
              x={center}
              y={small ? 399 : 428}
              label={i ? 'Request B' : 'Request A'}
              tone={tone}
              small={small}
            />
            {filled && (
              <Capsule
                x={center}
                y={small ? 436 : 468}
                label={i ? (profile ? withName : withoutName) : answerA}
                tone="mint"
                small
              />
            )}
          </g>
        )
      })}
      {index >= 3 && (
        <g id="profile">
          <g
            opacity={profile ? 1 : 0.52}
            transform={
              'translate(' + cx + ' ' + (small ? 470 : 367) + ') scale(' + (small ? 0.79 : 1) + ')'
            }
          >
            <Profile />
          </g>
          <Capsule
            x={cx}
            y={small ? 519 : 428}
            label={profile ? 'Profile · Jo' : 'Profile off'}
            tone={profile ? 'mint' : 'neutral'}
            small={small}
          />
        </g>
      )}
      {moving && !small && <Capsule x={cx} y={292} label={sequence(scene)} small />}
      {!reduced && paths.map((packet, i) => <Packet key={i} {...packet} order={i} />)}
      {!reduced && !moving && (
        <animate
          href={index === 0 ? '#a' : '#b'}
          attributeName="opacity"
          values=".4;1"
          dur=".25s"
        />
      )}
    </>
  )
}
