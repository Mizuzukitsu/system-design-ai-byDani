import { keys, lesson } from '../fixtures/L01.ts'

export const storageKey = 'ai-systems.v1'
export const initial = {
  last: '#/learn/L01/predict',
  viewed: [] as string[],
  attempts: 0,
  selfScore: null as number | null,
  correct: false,
  dark: false,
  large: false,
  reduced: false,
}
export type Progress = typeof initial
export function route(index: number, profile = true) {
  return '#/learn/L01/' + keys[index] + (profile ? '' : '?profile=off')
}
export function parse(hash: string) {
  const match = /^#\/learn\/L01\/(\w+)(?:\?profile=(on|off))?$/.exec(hash)
  if (!match) return null
  const index = keys.indexOf(match[1])
  if (index < 0) return null
  const enabled = match[2] !== 'off'
  const variant = lesson.variants[enabled ? 0 : 1]
  return { index, enabled, variant, step: variant.steps[index] }
}
export function restore(raw: string | null): Progress {
  if (!raw) return initial
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data.viewed) || !Number.isSafeInteger(data.attempts) || data.attempts < 0)
      return initial
    return {
      last: typeof data.last === 'string' && parse(data.last) ? data.last : initial.last,
      viewed: keys.filter((k) => data.viewed.includes(k)),
      selfScore: [0, 1, 2, 3].includes(data.selfScore) ? data.selfScore : null,
      attempts: data.attempts,
      correct: data.attempts > 0 && data.correct === true,
      dark: data.dark === true,
      large: data.large === true,
      reduced: data.reduced === true,
    }
  } catch {
    return initial
  }
}
export function visit(progress: Progress, hash: string) {
  const scene = parse(hash)
  if (!scene) return progress
  const key = scene.step.key
  const viewed = progress.viewed.includes(key) ? progress.viewed : [...progress.viewed, key]
  return { ...progress, last: hash, viewed }
}
export function complete(p: Progress) {
  return p.attempts > 0 && keys.every((k) => p.viewed.includes(k))
}
