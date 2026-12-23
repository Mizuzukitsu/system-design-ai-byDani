import * as L01 from '../fixtures/L01.ts'
import * as L02 from '../fixtures/L02.ts'
import * as L03 from '../fixtures/L03.ts'
import * as L04 from '../fixtures/L04.ts'
import * as L05 from '../fixtures/L05.ts'
import * as L06 from '../fixtures/L06.ts'
import * as L07 from '../fixtures/L07.ts'
import * as C01 from '../fixtures/C01.ts'

export const lessons = { L01, L02, L03, L04, L05, L06, L07, C01 }
export type LessonId = keyof typeof lessons
export type Variant = (typeof lessons)[LessonId]['lesson']['variants'][number]

export function isLesson(id: string): id is LessonId {
  return Object.hasOwn(lessons, id)
}
