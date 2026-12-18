import * as L01 from '../fixtures/L01.ts'
import * as L02 from '../fixtures/L02.ts'

export const lessons = { L01, L02 }
export type LessonId = keyof typeof lessons

export function isLesson(id: string): id is LessonId {
  return Object.hasOwn(lessons, id)
}
