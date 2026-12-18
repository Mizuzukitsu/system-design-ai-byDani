import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TokenDiagram } from './TokenDiagram'
import type { Scene } from './state'
import { Model, Paint, Profile, Tray } from './Artwork'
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
const packetColors = ['#ffb04e', '#8fc877', '#c8a9eb']
function Packet({ path, color, order }: { path: string; color: number; order: number }) {
  const begin = order * 0.9 + 's'
  return (
    <g opacity="0" aria-hidden="true">
      <circle r="7" stroke="var(--ink)" strokeWidth="2" fill={packetColors[color]} />
      <animateMotion begin={begin} dur=".85s" path={path} fill="freeze" />
      <animate
        attributeName="opacity"
        values="0;1;1;0"
        keyTimes="0;0.05;0.95;1"
        begin={begin}
        dur=".85s"
      />
    </g>
  )
}

type Props = { scene: Scene; go: (i: number) => void; reduced: boolean; onText: () => void }
export function Stage({ scene: current, go, reduced, onText }: Props) {
  const { step, index, id, variant } = current
  const tokens = id === 'L02'
  const small = useMedia('(max-width: 560px)')
  const svg = useRef<SVGSVGElement>(null)
  const [paused, setPaused] = useState(false)
  const [replay, setReplay] = useState(0)
  useLayoutEffect(() => setReplay(0), [step])
  const scene = [id, step.key, variant.id].join(':')
  const compact = tokens || index < 3
  const portrait = compact ? '0 0 370 460' : '0 0 370 540'
  const run = () => {
    svg.current?.setCurrentTime(0)
    setPaused(false)
    setReplay((n) => n + 1)
  }
  useLayoutEffect(() => {
    setPaused(false)
    svg.current?.setCurrentTime(0)
  }, [scene, reduced, small])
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
          {step.metrics.slice(0, tokens || index >= 2 ? 3 : 2).map((m, i) => (
            <div className="metric" key={m.name}>
              <span>
                <Icon
                  name={
                    tokens
                      ? (['keyboard', 'doc', 'grid'] as const)[i]
                      : (['chat', 'lock', 'user'] as const)[i]
                  }
                  size={13}
                />
                {m.name}
              </span>
              <strong>
                {m.value}
                {!tokens && !i && <small> / 2</small>}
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
      <div className={compact ? 'drawing short' : 'drawing'}>
        <svg
          key={scene}
          ref={svg}
          role={tokens ? 'group' : 'img'}
          aria-labelledby="picture-title"
          aria-describedby="description"
          viewBox={small ? portrait : '0 0 760 490'}
        >
          {tokens ? (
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
      {!tokens && small && index >= 1 && index <= 3 && (
        <strong className="sequence">{sequence(current)}</strong>
      )}
      <figcaption>
        {tokens ? (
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
        {tokens && (
          <button
            className="jumpGuide"
            onClick={() => {
              const guide = document.getElementById('guide')
              guide?.focus({ preventScroll: true })
              guide?.scrollIntoView({ block: 'start' })
            }}
          >
            {step.key === 'check' ? 'Answer' : step.key === 'predict' ? 'Predict' : 'Guide'}
            <Icon name="arrow" turn={90} />
          </button>
        )}
        <button onClick={onText}>
          <Icon name="list" />
          Transcript
        </button>
      </figcaption>
      {reduced && replay > 0 && (
        <div className="staticReplay">
          Replay {replay} · {step.transcript}
        </div>
      )}
      <span className="sr" role="status">
        {replay ? 'Replay ' + replay + '. ' : ''}
        {step.heading}. {step.transcript}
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
