// Connects pure engine rules to storage. All rule decisions come from src/engine.
import { QUEST_DEFS, type QuestDef } from '../data/quests'
import { canSelectQuest } from '../engine/coins'
import { isSummaryComplete, validateBook, type BookFailReason } from '../engine/evidence'
import { validatePageEvidence, type PageCheckFailReason } from '../engine/pageCheck'
import { assessQuestReward, questCoinsOnDay, totalExp, type QuestReward } from '../engine/questReward'
import { getGameDay, getGameWeek, toLocalIso } from '../engine/time'
import { DEFAULT_PLAYER } from '../storage/db'
import type {
  BookRow, BuildingRow, DailyPick, DailyPicksRow, QuestRow, SettingsRow, WalletTxRow,
} from '../storage/db'
import type { StorageRepo } from '../storage/repo'

/** Phase 1: the orange cat always walks on the island. */
const CAT_ACTIVE = true
export const LIBRARY_ID = 'library'

export type GameErrorCode =
  | PageCheckFailReason
  | BookFailReason
  | 'unknown_item'
  | 'picks_full'
  | 'already_done'
  | 'book_missing'
  | 'photo_missing'
  | 'summary_missing'

export class GameError extends Error {
  constructor(readonly code: GameErrorCode) {
    super(code)
  }
}

export interface GameState {
  gameDay: string
  week: { weekStart: string; weekEnd: string }
  balance: number
  exp: number
  questCoinsToday: number
  quests: QuestRow[]
  wallet: WalletTxRow[]
  books: BookRow[]
  library: BuildingRow
  settings: SettingsRow
  picks: DailyPick[]
}

export interface SubmitInput {
  pickId: string
  questId: string
  bookId: string
  startPage: number
  endPage: number
  photo: string | null
  summary: string[]
}

export interface SubmitResult {
  reward: QuestReward
  bookBefore: BookRow
  bookAfter: BookRow
  pagesRead: number
}

export class Game {
  private queue: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly repo: StorageRepo,
    private readonly playerId = DEFAULT_PLAYER,
  ) {}

  /** Runs actions one at a time, so a double tap can never spend or earn twice. */
  private run<T>(action: () => Promise<T>): Promise<T> {
    const result = this.queue.then(action)
    this.queue = result.catch(() => undefined)
    return result
  }

  load(now: Date): Promise<GameState> {
    return this.run(() => this.read(now))
  }

  private async read(now: Date): Promise<GameState> {
    const { repo, playerId } = this
    await repo.initPlayer(playerId, now)
    const gameDay = getGameDay(now)
    const [quests, wallet, books, library, settings, picks] = await Promise.all([
      repo.getQuestsForPlayer(playerId),
      repo.getWalletHistory(playerId),
      repo.getBooks(playerId),
      repo.getBuilding(playerId, LIBRARY_ID),
      repo.getSettings(playerId),
      repo.getDailyPicks(playerId, gameDay),
    ])
    if (!library || !settings) throw new Error('Player data is incomplete')
    return {
      gameDay,
      week: getGameWeek(now),
      balance: wallet.reduce((sum, t) => sum + t.amount, 0),
      exp: totalExp(quests),
      questCoinsToday: questCoinsOnDay(quests, gameDay),
      quests: quests.sort((a, b) => Date.parse(a.done_at) - Date.parse(b.done_at)),
      wallet,
      books,
      library,
      settings,
      picks: picks?.picks ?? [],
    }
  }

  // --- Books ---

  saveBook(input: { id?: string; title: string; totalPages: number; lastReadPage: number }): Promise<void> {
    return this.run(async () => {
      const problem = validateBook(input)
      if (problem) throw new GameError(problem)
      await this.repo.saveBook({
        id: input.id ?? newId('book'),
        player_id: this.playerId,
        title: input.title.trim(),
        totalPages: input.totalPages,
        lastReadPage: input.lastReadPage,
      })
    })
  }

  // --- Daily quests ---

  private picksRow(gameDay: string, picks: DailyPick[]): DailyPicksRow {
    return { id: `${this.playerId}_${gameDay}`, player_id: this.playerId, game_day: gameDay, picks }
  }

  pickQuest(questId: string, now: Date): Promise<void> {
    return this.run(async () => {
      questDef(questId)
      const { gameDay, picks } = await this.read(now)
      if (!canSelectQuest(picks.length)) throw new GameError('picks_full')
      const next = [...picks, { id: newId('pick'), questId, doneQuestRowId: null }]
      await this.repo.commit({ dailyPicks: [this.picksRow(gameDay, next)] })
    })
  }

  unpickQuest(pickId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const { gameDay, picks } = await this.read(now)
      const next = picks.filter(p => p.id !== pickId || p.doneQuestRowId !== null)
      await this.repo.commit({ dailyPicks: [this.picksRow(gameDay, next)] })
    })
  }

  submitQuest(input: SubmitInput, now: Date): Promise<SubmitResult> {
    return this.run(async () => {
      const state = await this.read(now)
      const { gameDay, quests, library } = state
      const def = questDef(input.questId)
      const book = state.books.find(b => b.id === input.bookId)
      if (!book) throw new GameError('book_missing')

      let picks = state.picks
      const pick = picks.find(p => p.id === input.pickId)
      if (pick?.doneQuestRowId) throw new GameError('already_done')
      if (!pick) {
        // The form was opened before 04:00 and sent after it: carry the pick into the new day.
        if (!canSelectQuest(picks.length)) throw new GameError('picks_full')
        picks = [...picks, { id: input.pickId, questId: def.id, doneQuestRowId: null }]
      }

      const check = validatePageEvidence({
        startPage: input.startPage,
        endPage: input.endPage,
        lastReadPage: book.lastReadPage,
        bookTotalPages: book.totalPages,
        questSize: def.size,
      })
      if (!check.valid) throw new GameError(check.reason!)
      if (def.evidenceType === 'photo' && !input.photo) throw new GameError('photo_missing')
      if (def.summaryRequired && !isSummaryComplete(input.summary)) throw new GameError('summary_missing')

      const reward = assessQuestReward({
        questId: def.id, area: def.area, size: def.size, gameDay, history: quests, catActive: CAT_ACTIVE,
      })
      const doneAt = toLocalIso(now)
      const number = quests.filter(q => q.game_day === gameDay).length + 1
      const rowId = `q_${gameDay.replaceAll('-', '')}_${String(number).padStart(2, '0')}`
      const questRow: QuestRow = {
        id: rowId,
        player_id: this.playerId,
        title: def.title,
        area: def.area,
        size: def.size,
        evidence_type: def.evidenceType,
        evidence_value: `หน้า ${input.startPage} ถึง ${input.endPage}`,
        done_at: doneAt,
        game_day: gameDay,
        coins: reward.coins,
        source: 'game',
        quest_id: def.id,
        book_id: book.id,
        start_page: input.startPage,
        end_page: input.endPage,
        ...(def.summaryRequired ? { summary: input.summary.map(s => s.trim()).filter(Boolean) } : {}),
      }
      const bookAfter = { ...book, lastReadPage: Math.max(book.lastReadPage, input.endPage) }

      await this.repo.commit({
        quests: [questRow],
        books: [bookAfter],
        buildings: library.questDays.includes(gameDay)
          ? []
          : [{ ...library, questDays: [...library.questDays, gameDay] }],
        dailyPicks: [this.picksRow(gameDay, picks.map(p =>
          p.id === input.pickId ? { ...p, doneQuestRowId: rowId } : p))],
        wallet: reward.coins > 0
          ? [this.tx(`tx_${rowId}`, reward.coins, 'quest', rowId, now)]
          : [],
        photos: def.evidenceType === 'photo' && input.photo
          ? [{ id: rowId, player_id: this.playerId, data_url: input.photo }]
          : [],
      })
      return { reward, bookBefore: book, bookAfter, pagesRead: input.endPage - input.startPage + 1 }
    })
  }

  private tx(
    id: string, amount: number, reason: WalletTxRow['reason'], ref: string, now: Date,
  ): WalletTxRow {
    return {
      id, player_id: this.playerId, amount, reason, ref,
      done_at: toLocalIso(now), game_day: getGameDay(now),
    }
  }
}

export function questDef(questId: string): QuestDef {
  const def = QUEST_DEFS.find(q => q.id === questId)
  if (!def) throw new GameError('unknown_item')
  return def
}

/** What a quest would pay if it were completed right now. */
export function previewReward(state: GameState, def: QuestDef): QuestReward {
  return assessQuestReward({
    questId: def.id, area: def.area, size: def.size,
    gameDay: state.gameDay, history: state.quests, catActive: CAT_ACTIVE,
  })
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}
