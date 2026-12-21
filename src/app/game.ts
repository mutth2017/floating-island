// Connects pure engine rules to storage. All rule decisions come from src/engine.
import { ALL_QUESTS, type QuestDef } from '../data/quests'
import { ANIMALS, STARTER_ANIMAL_ID, type AnimalDef } from '../data/animals'
import { BUILDINGS, BUILDING_IDS, type BuildingDef } from '../data/buildings'
import { BUILDING_QUIZZES } from '../data/quizQuestions'
import { DECORATION_IDS, SHOP_ITEMS, type ShopItemDef } from '../data/shopItems'
import { companionBonus, eggProgress, eggsUntilSure, hatchEgg, rankOdds, walkingAnimals, type EggProgress, type EggType, type RankOdds } from '../engine/eggs'
import { quoteBuild, type BuildQuote } from '../engine/build'
import { canSelectQuest } from '../engine/coins'
import { isCardComplete, makeDrugQuiz, type DrugCardInput, type DrugQuestion } from '../engine/drugQuiz'
import { isSummaryComplete, validateBook, type BookFailReason } from '../engine/evidence'
import { isBonusUnlocked, languageStreak, studyWeek } from '../engine/language'
import { validatePageEvidence, type PageCheckFailReason } from '../engine/pageCheck'
import { checkEvidence, recordEvidence, type EvidenceFailReason, type FieldAnswer } from '../engine/questEvidence'
import type { Rng } from '../engine/rng'
import { assessQuestReward, questCoinsOnDay, totalExp, type QuestReward } from '../engine/questReward'
import { getQuizStatus, isQuizPassed, type QuizStatus } from '../engine/quiz'
import { checkPurchase, type PurchaseCheck } from '../engine/shop'
import { getGameDay, getGameWeek, toLocalIso } from '../engine/time'
import { areTiersValid, type Tiers } from '../engine/tiers'
import type { BuildingLevel, Difficulty } from '../engine/types'
import { checkUpgrade, listUpgradeNeeds, type UpgradeInput, type UpgradeNeeds } from '../engine/upgrade'
import { summarizeWeek, type WeekSummary } from '../engine/weekSummary'
import { checkWeeklyGoal, pickWeeklyBoxReward, type WeeklyBoxResult } from '../engine/weeklyGoal'
import { DEFAULT_PLAYER } from '../storage/db'
import type {
  BookRow, BoxRow, BuildingRow, DailyPick, DailyPicksRow, DrugCardRow, EggProgressRow, EggRow, InventoryRow, Language, QuestRow, QuizAttemptRow, SettingsRow, WalletTxRow,
} from '../storage/db'
import { exportAll, importAll, importLosses, type ImportLosses } from '../storage/exportImport'
import type { Phase2Rows, StorageRepo, Writes } from '../storage/repo'
import { setUpPhase2 } from './phase2Setup'
import { ECONOMY } from '../config/economy'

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
  | 'cannot_buy'
  | 'cannot_upgrade'
  | 'quiz_unavailable'
  | 'setting_invalid'
  | 'box_missing'
  | 'cannot_build'
  | 'tiers_invalid'
  | 'egg_missing'
  | 'animal_missing'
  | EvidenceFailReason
  | QuestBlock

/** Why a quest cannot be picked right now */
export type QuestBlock = 'not_built' | 'bonus_locked' | 'wrong_hour' | 'once_per_day' | 'cards_needed'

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
  ownedItemIds: string[]
  quizAttempts: QuizAttemptRow[]
  weekSummary: WeekSummary
  weeklyClaimed: boolean
  /** Weekly goals passed since the beginning */
  weeklyGoalsPassed: number
  unopenedBoxes: BoxRow[]
  /** Null while the phase 2 switch is off */
  phase2: Phase2State | null
}

export interface Phase2State extends Phase2Rows {
  buildings: BuildingRow[]
}

export interface HatchedEgg {
  egg: EggRow
  animal: AnimalDef
  isNew: boolean
  affection: number
}

export interface SubmitInput {
  pickId: string
  questId: string
  bookId: string
  startPage: number
  endPage: number
  photo: string | null
  summary: string[]
  /** One answer per entry in the quest's `fields` */
  answers?: FieldAnswer[]
  language?: Language
}

export interface SubmitResult {
  reward: QuestReward
  quest: QuestRow
  /** Null for quests without a book */
  bookBefore: BookRow | null
  bookAfter: BookRow | null
  pagesRead: number
  /** True when this quest completed the weekly goal */
  weeklyGoalReached: boolean
}

export class Game {
  private queue: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly repo: StorageRepo,
    private readonly playerId = DEFAULT_PLAYER,
    private readonly phase2 = false,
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
    const [quests, wallet, books, library, settings, picks, inventory, quizAttempts, boxes] = await Promise.all([
      repo.getQuestsForPlayer(playerId),
      repo.getWalletHistory(playerId),
      repo.getBooks(playerId),
      repo.getBuilding(playerId, LIBRARY_ID),
      repo.getSettings(playerId),
      repo.getDailyPicks(playerId, gameDay),
      repo.getInventory(playerId),
      repo.getQuizAttempts(playerId),
      repo.getBoxes(playerId),
    ])
    if (!library || !settings) throw new Error('Player data is incomplete')
    const phase2 = this.phase2 ? await this.readPhase2(settings, boxes.length, now) : null
    const week = getGameWeek(now)
    return {
      gameDay,
      week,
      balance: wallet.reduce((sum, t) => sum + t.amount, 0),
      exp: totalExp(quests),
      questCoinsToday: questCoinsOnDay(quests, gameDay),
      quests: quests.sort((a, b) => Date.parse(a.done_at) - Date.parse(b.done_at)),
      wallet,
      books,
      library,
      settings,
      // With phase 2 off, an unfinished phase 2 pick is left out so it does not hold a place.
      picks: (picks?.picks ?? []).filter(p => this.phase2 || p.doneQuestRowId || questDef(p.questId).area === LIBRARY_ID),
      ownedItemIds: inventory.filter(i => i.quantity > 0).map(i => i.itemId),
      quizAttempts,
      weekSummary: summarizeWeek(week.weekStart, gameDay, quests, wallet),
      weeklyClaimed: boxes.some(b => b.week_start === week.weekStart),
      weeklyGoalsPassed: boxes.length,
      unopenedBoxes: boxes.filter(b => b.opened_at === null),
      phase2,
    }
  }

  /** Phase 1 data gets its phase 2 rows on first use, also after importing a phase 1 file. */
  private async readPhase2(settings: SettingsRow, weeklyGoalsPassed: number, now: Date): Promise<Phase2State> {
    const { repo, playerId } = this
    const rows = await repo.getPhase2(playerId)
    const writes = setUpPhase2(playerId, rows, settings, now)
    if (writes) await repo.commit(writes)
    const buildings = await repo.getBuildings(playerId)
    const eggs = earnedEggs(playerId, rows.eggs, buildings, weeklyGoalsPassed, now)
    if (eggs) await repo.commit(eggs)
    return { ...(writes || eggs ? await repo.getPhase2(playerId) : rows), buildings }
  }

  // --- Eggs and animals ---

  /** The result is saved before anything is shown, so closing the game never loses or changes it. */
  openEgg(eggId: string, rng: Rng, now: Date): Promise<HatchedEgg> {
    return this.run(async () => {
      const { phase2 } = await this.read(now)
      const egg = phase2?.eggs.find(e => e.id === eggId && e.opened_at === null)
      if (!phase2 || !egg) throw new GameError('egg_missing')
      const before = missStreak(phase2)
      const result = hatchEgg(egg.type, before, ANIMALS, rng)
      const openedAt = toLocalIso(now)
      const { animal } = result
      const old = phase2.animals.find(a => a.animal_id === animal.id)
      const opened: EggRow = {
        ...egg, opened_at: openedAt, rank: result.rank, animal_id: animal.id, pity_counter: before,
      }
      const affection = old ? old.affection + 1 : 0
      await this.repo.commit({
        eggs: [opened],
        animals: [{
          id: `${this.playerId}_${animal.id}`, player_id: this.playerId, animal_id: animal.id, rank: animal.rank,
          count: (old?.count ?? 0) + 1, affection, obtained_at: old?.obtained_at ?? openedAt,
        }],
        eggProgress: [progressRow(this.playerId, 'pity', result.missStreak)],
      })
      return { egg: opened, animal, isNew: !old, affection }
    })
  }

  setCompanion(animalId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const { phase2 } = await this.read(now)
      if (!phase2?.animals.some(a => a.animal_id === animalId)) throw new GameError('animal_missing')
      await this.repo.commit({ companion: [{ id: this.playerId, player_id: this.playerId, animal_id: animalId }] })
    })
  }

  // --- Books ---

  saveBook(input: { id?: string; title: string; totalPages: number; lastReadPage: number; buildingId?: string }): Promise<void> {
    return this.run(async () => {
      const problem = validateBook(input)
      if (problem) throw new GameError(problem)
      await this.repo.saveBook({
        id: input.id ?? newId('book'),
        player_id: this.playerId,
        title: input.title.trim(),
        totalPages: input.totalPages,
        lastReadPage: input.lastReadPage,
        ...(input.buildingId && input.buildingId !== LIBRARY_ID ? { building_id: input.buildingId } : {}),
      })
    })
  }

  // --- Daily quests ---

  private picksRow(gameDay: string, picks: DailyPick[]): DailyPicksRow {
    return { id: `${this.playerId}_${gameDay}`, player_id: this.playerId, game_day: gameDay, picks }
  }

  pickQuest(questId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const def = questDef(questId)
      const state = await this.read(now)
      const { gameDay, picks } = state
      const block = questBlock(state, def, now)
      if (block) throw new GameError(block)
      if (!def.bonus && !canSelectQuest(mainPickCount(picks))) throw new GameError('picks_full')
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
      const { gameDay, quests } = state
      const def = questDef(input.questId)
      const building = buildingRow(state, def.area)
      if (!building) throw new GameError('not_built')
      const book = def.pagesRequired > 0
        ? state.books.find(b => b.id === input.bookId && bookBuilding(b) === def.area) ?? null
        : null
      if (def.pagesRequired > 0 && !book) throw new GameError('book_missing')

      let picks = state.picks
      const pick = picks.find(p => p.id === input.pickId)
      if (pick?.doneQuestRowId) throw new GameError('already_done')
      if (!pick) {
        // The form was opened before 04:00 and sent after it: carry the pick into the new day.
        if (!def.bonus && !canSelectQuest(mainPickCount(picks))) throw new GameError('picks_full')
        picks = [...picks, { id: input.pickId, questId: def.id, doneQuestRowId: null }]
      }

      if (book) {
        const check = validatePageEvidence({
          startPage: input.startPage,
          endPage: input.endPage,
          lastReadPage: book.lastReadPage,
          bookTotalPages: book.totalPages,
          questSize: def.size,
        })
        if (!check.valid) throw new GameError(check.reason!)
      }
      const fields = def.fields ?? []
      const answers = input.answers ?? []
      const problem = checkEvidence(fields, answers)
      if (problem) throw new GameError(problem)
      const evidence = recordEvidence(fields, answers)
      const photo = evidence.photo ?? input.photo
      if (def.evidenceType === 'photo' && !photo) throw new GameError('photo_missing')
      if (def.summaryRequired && !isSummaryComplete(input.summary)) throw new GameError('summary_missing')

      const language = languageFor(state, def, input.language)

      const reward = assessQuestReward({
        questId: def.id, area: def.area, size: def.size, gameDay, history: quests, catActive: CAT_ACTIVE, companionBonus: companionMultiplier(state),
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
        evidence_value: [book && `หน้า ${input.startPage} ถึง ${input.endPage}`, evidence.value].filter(Boolean).join(' · '),
        done_at: doneAt,
        game_day: gameDay,
        coins: reward.coins,
        source: 'game',
        quest_id: def.id,
        ...(book ? { book_id: book.id, start_page: input.startPage, end_page: input.endPage } : {}),
        ...(def.summaryRequired ? { summary: input.summary.map(s => s.trim()).filter(Boolean) } : {}),
        ...(evidence.lines.length > 0 ? { summary: evidence.lines } : {}),
        ...(language ? { language } : {}),
      }
      const bookAfter = book && { ...book, lastReadPage: Math.max(book.lastReadPage, input.endPage) }

      const weekly = this.weeklyRewardWrites(state, [...quests, questRow], state.settings, now)

      await this.repo.commit({
        quests: [questRow],
        books: bookAfter ? [bookAfter] : [],
        buildings: building.questDays.includes(gameDay)
          ? []
          : [{ ...building, questDays: [...building.questDays, gameDay] }],
        dailyPicks: [this.picksRow(gameDay, picks.map(p =>
          p.id === input.pickId ? { ...p, doneQuestRowId: rowId } : p))],
        wallet: [
          ...(reward.coins > 0 ? [this.tx(`tx_${rowId}`, reward.coins, 'quest', rowId, now)] : []),
          ...(weekly?.wallet ?? []),
        ],
        settings: weekly?.settings ?? [],
        boxes: weekly?.boxes ?? [],
        photos: def.evidenceType === 'photo' && photo
          ? [{ id: rowId, player_id: this.playerId, data_url: photo }]
          : [],
        drugCards: evidence.card ? [this.cardRow(`card_${rowId}`, evidence.card, doneAt)] : [],
        languageTrack: language ? [{
          id: this.playerId, player_id: this.playerId, language,
          zh_start_week: state.phase2!.languageTrack[0]?.zh_start_week ?? (language === 'zh' ? state.week.weekStart : null),
        }] : [],
      })
      return {
        reward, quest: questRow, bookBefore: book, bookAfter,
        pagesRead: book ? input.endPage - input.startPage + 1 : 0,
        weeklyGoalReached: weekly !== null,
      }
    })
  }

  // --- Drug cards ---

  /** Adds or corrects a card outside a quest. Pays nothing. */
  saveDrugCard(card: DrugCardInput & { id?: string }, now: Date): Promise<void> {
    return this.run(async () => {
      const state = await this.read(now)
      if (!state.phase2) throw new GameError('unknown_item')
      if (!isCardComplete(card)) throw new GameError('card_incomplete')
      const old = state.phase2.drugCards.find(c => c.id === card.id)
      await this.repo.commit({
        drugCards: [this.cardRow(old?.id ?? newId('card'), card, old?.created_at ?? toLocalIso(now))],
      })
    })
  }

  /** Quests already done with this card stay in the history. */
  deleteDrugCard(id: string): Promise<void> {
    return this.run(() => this.repo.deleteDrugCard(id))
  }

  private cardRow(id: string, card: DrugCardInput, createdAt: string): DrugCardRow {
    return {
      id, player_id: this.playerId, name: card.name.trim(), group: card.group.trim(),
      indication: card.indication.trim(), side_effect: card.side_effect.trim(), created_at: createdAt,
    }
  }

  // --- Weekly goal ---

  /** Rows that pay this week's reward, or null if the goal is not met or was already paid. */
  private weeklyRewardWrites(
    state: GameState, quests: QuestRow[], settings: SettingsRow, now: Date,
  ): Pick<Writes, 'wallet' | 'settings' | 'boxes'> | null {
    const { weekStart } = state.week
    const { canClaim } = checkWeeklyGoal({
      questDaysThisWeek: summarizeWeek(weekStart, state.gameDay, quests, []).questDays,
      weeklyGoal: settings.weeklyGoal,
      alreadyClaimedThisWeek: state.weeklyClaimed,
    })
    if (!canClaim) return null
    return {
      wallet: [this.tx(`tx_${this.playerId}_weekly_${weekStart}`, ECONOMY.weeklyRewardCoins, 'weekly_reward', weekStart, now)],
      settings: [{ ...settings, weeklyGoalClaimedWeek: weekStart }],
      boxes: [{
        id: `${this.playerId}_${weekStart}`, player_id: this.playerId,
        week_start: weekStart, opened_at: null, reward: null,
      }],
    }
  }

  /** `random` is 0 to 1 (exclusive), like Math.random(). */
  openBox(boxId: string, random: number, now: Date): Promise<WeeklyBoxResult> {
    return this.run(async () => {
      const state = await this.read(now)
      const box = state.unopenedBoxes.find(b => b.id === boxId)
      if (!box) throw new GameError('box_missing')
      const result = pickWeeklyBoxReward(
        { ownedDecorationIds: state.ownedItemIds, allDecorationIds: DECORATION_IDS },
        Math.floor(random * 1_000_000),
      )
      const isCoins = result.type === 'coins'
      await this.repo.commit({
        boxes: [{ ...box, opened_at: toLocalIso(now), reward: isCoins ? 'coins' : result.decorationId }],
        wallet: isCoins ? [this.tx(`tx_box_${box.id}`, result.coins, 'box_reward', box.id, now)] : [],
        inventory: isCoins ? [] : [this.decorationRow(result.decorationId)],
      })
      return result
    })
  }

  private decorationRow(itemId: string): InventoryRow {
    return { id: `${this.playerId}_${itemId}`, player_id: this.playerId, itemId, quantity: 1 }
  }

  // --- Shop and upgrades ---

  buyItem(itemId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const state = await this.read(now)
      const item = SHOP_ITEMS.find(i => i.id === itemId)
      if (!item) throw new GameError('unknown_item')
      if (!purchaseCheck(state, item).canBuy) throw new GameError('cannot_buy')
      await this.repo.commit({
        wallet: [this.tx(newId('tx'), -item.price, 'shop_purchase', item.id, now)],
        // Treats are eaten on the spot, so only decorations are stored.
        inventory: item.type === 'decoration' ? [this.decorationRow(item.id)] : [],
      })
    })
  }

  upgradeLibrary(now: Date): Promise<void> {
    return this.upgradeBuilding(LIBRARY_ID, now)
  }

  upgradeBuilding(buildingId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const state = await this.read(now)
      const input = upgradeInput(state, buildingId)
      if (!input) throw new GameError('cannot_upgrade')
      const check = checkUpgrade(input)
      if (!check.canUpgrade) throw new GameError('cannot_upgrade')
      await this.repo.commit({
        wallet: [this.tx(newId('tx'), -check.price, 'upgrade', `${buildingId}_lv${input.targetLevel}`, now)],
        buildings: [{ ...buildingRow(state, buildingId)!, level: input.targetLevel }],
      })
    })
  }

  /** Builds a new building: free while free places are left, otherwise for coins. */
  build(buildingId: string, now: Date): Promise<void> {
    return this.run(async () => {
      const state = await this.read(now)
      const def = buildingDef(buildingId)
      const quote = buildQuote(state, buildingId)
      if (!quote?.canBuild) throw new GameError('cannot_build')
      await this.repo.commit({
        buildings: [{
          id: `${this.playerId}_${def.id}`, player_id: this.playerId, buildingId: def.id, level: 1,
          difficulty: tierOf(state, def.id), questDays: [], built_at: toLocalIso(now), price_paid: quote.price,
        }],
        wallet: quote.price > 0
          ? [this.tx(`tx_${this.playerId}_build_${def.id}`, -quote.price, 'build', def.id, now)]
          : [],
      })
    })
  }

  setTiers(tiers: Tiers, now: Date): Promise<void> {
    return this.run(async () => {
      const state = await this.read(now)
      if (!state.phase2 || !areTiersValid(tiers, BUILDING_IDS)) throw new GameError('tiers_invalid')
      await this.repo.commit({
        buildingTiers: BUILDING_IDS.map(id => ({
          id: `${this.playerId}_${id}`, player_id: this.playerId, building_id: id, tier: tiers[id]!,
        })),
        buildings: state.phase2.buildings.map(b => ({ ...b, difficulty: tiers[b.buildingId]! })),
        // Phase 1 reads the library tier from settings.
        settings: [{ ...state.settings, libraryDifficulty: tiers[LIBRARY_ID]! }],
      })
    })
  }

  /** `answers`: one self-judged result per quiz question. `bookId` only matters for buildings with books. */
  submitQuiz(bookId: string, answers: boolean[], now: Date, buildingId = LIBRARY_ID): Promise<QuizAttemptRow> {
    return this.run(async () => {
      const state = await this.read(now)
      if (buildingRow(state, buildingId)?.level !== 2 || quizStatus(state, buildingId) !== 'available' ||
          answers.length !== quizQuestions(buildingId).length) {
        throw new GameError('quiz_unavailable')
      }
      if (buildingDef(buildingId).uses === 'books' && !state.books.some(b => b.id === bookId)) throw new GameError('book_missing')
      const score = answers.filter(Boolean).length
      const attempt: QuizAttemptRow = {
        id: `${this.playerId}_${buildingId}_${state.week.weekStart}`,
        player_id: this.playerId,
        buildingId,
        book_id: bookId,
        week_start: state.week.weekStart,
        score,
        total: answers.length,
        passed: isQuizPassed(score, answers.length, tierOf(state, buildingId)),
        done_at: toLocalIso(now),
      }
      await this.repo.commit({ quizAttempts: [attempt] })
      return attempt
    })
  }

  // --- Settings and backup ---

  /** Returns true when a lower goal is already met, which pays this week's reward right away. */
  updateSettings(change: { weeklyGoal?: number; libraryDifficulty?: Difficulty }, now: Date): Promise<boolean> {
    return this.run(async () => {
      const state = await this.read(now)
      const { settings, library } = state
      const next = { ...settings, ...change }
      if (!Number.isInteger(next.weeklyGoal) ||
          next.weeklyGoal < ECONOMY.weeklyGoalMin || next.weeklyGoal > ECONOMY.weeklyGoalMax) {
        throw new GameError('setting_invalid')
      }
      const weekly = this.weeklyRewardWrites(state, state.quests, next, now)
      await this.repo.commit({
        settings: [next],
        ...weekly,
        buildings: [{ ...library, difficulty: next.libraryDifficulty }],
      })
      return weekly !== null
    })
  }

  exportJson(): Promise<string> {
    return this.run(() => exportAll(this.repo, this.playerId))
  }

  /** Remembers that the player has just saved a backup file. */
  markBackup(now: Date): Promise<void> {
    return this.run(async () => {
      const { settings, gameDay } = await this.read(now)
      await this.repo.saveSettings({ ...settings, lastBackupDay: gameDay })
    })
  }

  /** What importing this file would remove from the device. Rejects if the file cannot be used. */
  importLosses(json: string): Promise<ImportLosses> {
    return this.run(() => importLosses(this.repo, json, this.playerId))
  }

  /** Replaces all data. The caller asks for confirmation first. */
  importJson(json: string): Promise<void> {
    return this.run(() => importAll(this.repo, json, this.playerId))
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
  const def = ALL_QUESTS.find(q => q.id === questId)
  if (!def) throw new GameError('unknown_item')
  return def
}

/** Picks that use one of the 3 daily places. */
export const mainPickCount = (picks: readonly DailyPick[]): number =>
  picks.filter(p => !questDef(p.questId).bonus).length

export const bookBuilding = (book: BookRow): string => book.building_id ?? LIBRARY_ID

/** Why this quest cannot be picked now, or null when it can. The daily limit is checked apart. */
export function questBlock(state: GameState, def: QuestDef, now: Date): QuestBlock | null {
  if (!buildingRow(state, def.area)) return 'not_built'
  if (def.bonus && !englishStreak(state).bonusOpen) return 'bonus_locked'
  if (def.hours && (now.getHours() < def.hours.from || now.getHours() >= def.hours.to)) return 'wrong_hour'
  if (def.oncePerDay && state.picks.some(p => p.questId === def.id)) return 'once_per_day'
  if (def.fields?.some(f => f.kind === 'drugQuiz') && drugQuiz(state, def, Math.random).length === 0) return 'cards_needed'
  return null
}

/** New questions from the player's own cards; empty while there are too few cards. */
export function drugQuiz(state: GameState, def: QuestDef, rng: Rng): DrugQuestion[] {
  const field = def.fields?.find(f => f.kind === 'drugQuiz')
  return field?.kind === 'drugQuiz' ? makeDrugQuiz(state.phase2?.drugCards ?? [], field.questions, rng) : []
}

export function englishStreak(state: GameState): { days: number; bonusOpen: boolean } {
  const days = state.quests.filter(q => q.language === 'en').map(q => q.game_day)
  return { days: languageStreak(days, state.gameDay), bonusOpen: isBonusUnlocked(days, state.gameDay) }
}

/** Which week of learning Chinese this is. Week 1 until the first Chinese quest. */
export const chineseWeek = (state: GameState): number =>
  studyWeek(state.phase2?.languageTrack[0]?.zh_start_week ?? null, state.week.weekStart)

function languageFor(state: GameState, def: QuestDef, chosen?: Language): Language | null {
  if (!state.phase2 || buildingDef(def.area).uses !== 'language') return null
  if (def.bonus) return 'en'
  return chosen ?? state.phase2.languageTrack[0]?.language ?? 'en'
}

// --- Eggs and animals ---

const progressRow = (playerId: string, source: string, counted: number): EggProgressRow =>
  ({ id: `${playerId}_${source}`, player_id: playerId, source, counted })

/**
 * New eggs for the quest days and weekly goals so far, or null when there are none.
 * Counted from the start every time with fixed ids, so days from phase 1 count and no egg is ever given twice.
 */
function earnedEggs(
  playerId: string, have: readonly EggRow[], buildings: readonly BuildingRow[], weeklyGoalsPassed: number, now: Date,
): Writes | null {
  const known = new Set(have.map(e => e.id))
  const sources = [
    ...buildings.map(b => ({ source: b.buildingId, type: 'building' as EggType, count: b.questDays.length })),
    { source: 'golden', type: 'golden' as EggType, count: weeklyGoalsPassed },
  ]
  const eggs = sources.flatMap(({ source, type, count }) =>
    Array.from({ length: eggProgress(type, count).eggs }, (_, i) => `${playerId}_egg_${source}_${i + 1}`)
      .filter(id => !known.has(id))
      .map((id): EggRow => ({
        id, player_id: playerId, type, source_building: type === 'building' ? source : null,
        earned_at: toLocalIso(now), opened_at: null, rank: null, animal_id: null, pity_counter: null,
      })))
  if (eggs.length === 0) return null
  return { eggs, eggProgress: sources.map(s => progressRow(playerId, s.source, s.count)) }
}

const missStreak = (phase2: Phase2State): number =>
  phase2.eggProgress.find(p => p.source === 'pity')?.counted ?? 0

export const unopenedEggs = (state: GameState): EggRow[] =>
  state.phase2?.eggs.filter(e => e.opened_at === null) ?? []

export const buildingEggProgress = (building: BuildingRow): EggProgress =>
  eggProgress('building', building.questDays.length)

export const goldenEggProgress = (state: GameState): EggProgress => eggProgress('golden', state.weeklyGoalsPassed)

/** Chances for the next egg of this type, and within how many eggs B or better is certain. */
export function nextEggOdds(state: GameState, type: EggType): { odds: RankOdds; eggsUntilSure: number } {
  const streak = state.phase2 ? missStreak(state.phase2) : 0
  return { odds: rankOdds(type, streak), eggsUntilSure: eggsUntilSure(streak) }
}

export const companionId = (state: GameState): string =>
  state.phase2?.companion[0]?.animal_id ?? STARTER_ANIMAL_ID

export const animalDef = (animalId: string): AnimalDef => ANIMALS.find(a => a.id === animalId)!

/** Undefined while phase 2 is off: the engine then uses the phase 1 cat bonus. */
const companionMultiplier = (state: GameState): number | undefined =>
  state.phase2 ? companionBonus(animalDef(companionId(state)).rank) : undefined

export const islandAnimals = (state: GameState): string[] =>
  state.phase2 ? walkingAnimals(state.phase2.animals, companionId(state)) : []

/** What a quest would pay if it were completed right now. */
export function previewReward(state: GameState, def: QuestDef): QuestReward {
  return assessQuestReward({
    questId: def.id, area: def.area, size: def.size,
    gameDay: state.gameDay, history: state.quests, catActive: CAT_ACTIVE,
    companionBonus: companionMultiplier(state),
  })
}

export function purchaseCheck(state: GameState, item: ShopItemDef): PurchaseCheck {
  return checkPurchase({
    price: item.price,
    repeatable: item.repeatable,
    alreadyOwned: state.ownedItemIds.includes(item.id),
    walletBalance: state.balance,
  })
}

export function buildingDef(buildingId: string): BuildingDef {
  const def = BUILDINGS.find(b => b.id === buildingId)
  if (!def) throw new GameError('unknown_item')
  return def
}

/** The saved building, or undefined when it has not been built. */
export function buildingRow(state: GameState, buildingId: string): BuildingRow | undefined {
  return (state.phase2?.buildings ?? [state.library]).find(b => b.buildingId === buildingId)
}

export const buildingLevels = (state: GameState): Record<string, BuildingLevel> =>
  Object.fromEntries((state.phase2?.buildings ?? [state.library]).map(b => [b.buildingId, b.level]))

export function tierOf(state: GameState, buildingId: string): Difficulty {
  return state.phase2?.buildingTiers.find(t => t.building_id === buildingId)?.tier ?? state.settings.libraryDifficulty
}

/** What building this costs now, or null while phase 2 is off. */
export function buildQuote(state: GameState, buildingId: string): BuildQuote | null {
  if (!state.phase2) return null
  return quoteBuild({
    alreadyBuilt: buildingRow(state, buildingId) !== undefined,
    freeUsed: state.phase2.buildings.filter(b => !b.price_paid).length,
    walletBalance: state.balance,
  })
}

export const quizQuestions = (buildingId: string): readonly string[] => BUILDING_QUIZZES[buildingId] ?? []

export function quizStatus(state: GameState, buildingId = LIBRARY_ID): QuizStatus {
  return getQuizStatus(state.quizAttempts.filter(a => a.buildingId === buildingId), state.week.weekStart)
}

/** Engine input for a building's next upgrade, or null at the top level or when it is not built. */
function upgradeInput(state: GameState, buildingId: string): UpgradeInput | null {
  const { week, wallet } = state
  const building = buildingRow(state, buildingId)
  if (!building || building.level === 3) return null
  const upgrades = wallet.filter(t =>
    t.reason === 'upgrade' && t.game_day >= week.weekStart && t.game_day <= week.weekEnd)
  return {
    buildingId,
    targetLevel: building.level === 1 ? 2 : 3,
    difficulty: tierOf(state, buildingId),
    walletBalance: state.balance,
    questDays: building.questDays.length,
    quizPassed: quizStatus(state, buildingId) === 'passed',
    upgradesThisWeek: upgrades.length,
    buildingUpgradesThisWeek: upgrades.filter(t => t.ref.startsWith(`${buildingId}_lv`)).length,
  }
}

export interface UpgradePlan {
  targetLevel: 2 | 3
  price: number
  questDays: number
  questDaysRequired: number
  canUpgrade: boolean
  needs: UpgradeNeeds
}

export function upgradePlan(state: GameState, buildingId = LIBRARY_ID): UpgradePlan | null {
  const input = upgradeInput(state, buildingId)
  if (!input) return null
  const { price, questDaysRequired, canUpgrade } = checkUpgrade(input)
  return {
    targetLevel: input.targetLevel, questDays: input.questDays,
    price, questDaysRequired, canUpgrade, needs: listUpgradeNeeds(input),
  }
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}
