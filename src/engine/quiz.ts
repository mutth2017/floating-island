import { ECONOMY } from '../config/economy'
import type { Difficulty } from './types'

export function quizPassRate(difficulty: Difficulty): number {
  return ECONOMY.libraryUpgrade[difficulty].lv3.quizPassRate
}

/** Smallest number of confident answers that passes. The epsilon absorbs float error (5 * 0.6). */
export function quizPassScore(total: number, difficulty: Difficulty): number {
  return Math.ceil(total * quizPassRate(difficulty) - 1e-9)
}

export function isQuizPassed(score: number, total: number, difficulty: Difficulty): boolean {
  return total > 0 && score >= quizPassScore(total, difficulty)
}

export type QuizStatus = 'available' | 'passed' | 'retry_next_week'

/** One try per game week until passed. A pass is kept forever. */
export function getQuizStatus(
  attempts: readonly { passed: boolean; week_start: string }[],
  weekStart: string,
): QuizStatus {
  if (attempts.some(a => a.passed)) return 'passed'
  return attempts.some(a => a.week_start === weekStart) ? 'retry_next_week' : 'available'
}
