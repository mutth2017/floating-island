import { ECONOMY_PHASE2 } from '../config/economy'
import { shuffle, type Rng } from './rng'

export const CARD_FACTS = ['group', 'indication', 'side_effect'] as const
export type CardFact = (typeof CARD_FACTS)[number]

export type DrugCardInput = { name: string } & Record<CardFact, string>

export interface DrugQuestion {
  name: string
  fact: CardFact
  options: string[]
  answer: number
}

export interface DrugQuizResult {
  score: number
  total: number
  passed: boolean
}

const MAX_OPTIONS = 4

export const isCardComplete = (card: DrugCardInput): boolean =>
  [card.name, ...CARD_FACTS.map(f => card[f])].every(text => text.trim() !== '')

/** Questions come only from the player's own cards. Wrong options are the same fact on other cards. */
export function makeDrugQuiz(cards: readonly DrugCardInput[], count: number, rng: Rng): DrugQuestion[] {
  if (cards.length < ECONOMY_PHASE2.drugQuizMinCards) return []
  const questions = cards.flatMap(card => CARD_FACTS.flatMap(fact => {
    // Every value that is right for this drug name, in case it has two cards
    const right = new Set(cards.filter(c => c.name === card.name).map(c => c[fact]))
    const wrong = [...new Set(cards.map(c => c[fact]))].filter(value => !right.has(value))
    if (wrong.length === 0) return []
    const options = shuffle([card[fact], ...shuffle(wrong, rng).slice(0, MAX_OPTIONS - 1)], rng)
    return [{ name: card.name, fact, options, answer: options.indexOf(card[fact]) }]
  }))
  return shuffle(questions, rng).slice(0, count)
}

export function scoreDrugQuiz(
  questions: readonly DrugQuestion[], answers: readonly number[], passRate: number,
): DrugQuizResult {
  const score = questions.filter((q, i) => q.answer === answers[i]).length
  const total = questions.length
  return { score, total, passed: total > 0 && score >= Math.ceil(total * passRate - 1e-9) }
}
