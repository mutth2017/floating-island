import { describe, it, expect } from 'vitest'
import { getQuizStatus, isQuizPassed, quizPassScore } from './quiz'

describe('quiz score', () => {
  it('needs 3 / 4 / 4 of 5 for hard / medium / easy (60% / 70% / 80%)', () => {
    expect(quizPassScore(5, 'hard')).toBe(3)
    expect(quizPassScore(5, 'medium')).toBe(4)
    expect(quizPassScore(5, 'easy')).toBe(4)
  })
  it('passes at the score, fails below it', () => {
    expect(isQuizPassed(3, 5, 'hard')).toBe(true)
    expect(isQuizPassed(2, 5, 'hard')).toBe(false)
    expect(isQuizPassed(0, 0, 'hard')).toBe(false)
  })
})

describe('getQuizStatus', () => {
  const fail = { passed: false, week_start: '2026-12-14' }
  it('a failed try waits only until next week', () => {
    expect(getQuizStatus([], '2026-12-14')).toBe('available')
    expect(getQuizStatus([fail], '2026-12-14')).toBe('retry_next_week')
    expect(getQuizStatus([fail], '2026-12-21')).toBe('available')
  })
  it('a pass never expires', () => {
    expect(getQuizStatus([fail, { passed: true, week_start: '2026-12-21' }], '2027-03-01')).toBe('passed')
  })
})
