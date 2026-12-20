/**
 * Plays a 66-day season many times with the real engine and prints averages. Run: npm run sim
 * The player model below is an assumption, the rules and numbers are the game's own.
 */
import { ECONOMY, ECONOMY_PHASE2 } from '../src/config/economy'
import { ANIMALS } from '../src/data/animals'
import { SHOP_ITEMS } from '../src/data/shopItems'
import { quoteBuild } from '../src/engine/build'
import { companionBonus, eggProgress, hatchEgg, RANKS, rollRank, type EggType, type Rank } from '../src/engine/eggs'
import { assessQuestReward, type QuestHistoryEntry } from '../src/engine/questReward'
import { seededRng, shuffle, type Rng } from '../src/engine/rng'
import { weekDays } from '../src/engine/time'
import type { BuildingLevel, Difficulty, QuestSize } from '../src/engine/types'
import { checkUpgrade } from '../src/engine/upgrade'
import { checkWeeklyGoal, pickWeeklyBoxReward } from '../src/engine/weeklyGoal'

const DAYS = 66
const RUNS = 3000

interface Player {
  name: string
  weeklyGoalChance: number
  quests: [number, number]
  sizes: Record<QuestSize, number>
}

const PLAYERS: Player[] = [
  { name: 'ปกติ', weeklyGoalChance: 0.7, quests: [2, 3], sizes: { tiny: 0.25, small: 0.35, mid: 0.25, big: 0.15 } },
  { name: 'ขยันมาก', weeklyGoalChance: 1, quests: [3, 3], sizes: { tiny: 0, small: 0.1, mid: 0.4, big: 0.5 } },
]
/** Library and two free ones first; the fourth is bought. The player has favourites. */
const BUILDINGS: { id: string; tier: Difficulty; weight: number }[] = [
  { id: 'library', tier: 'medium', weight: 0.35 },
  { id: 'pharmacy', tier: 'hard', weight: 0.3 },
  { id: 'harbor', tier: 'medium', weight: 0.2 },
  { id: 'garden', tier: 'easy', weight: 0.15 },
]
const QUIZ_PASS_CHANCE = 0.8
const DECORATIONS = SHOP_ITEMS.filter(i => i.type === 'decoration')

function weighted<T>(items: readonly T[], weight: (item: T) => number, rng: Rng): T {
  let roll = rng() * items.reduce((sum, i) => sum + weight(i), 0)
  return items.find(i => (roll -= weight(i)) < 0) ?? items.at(-1)!
}

function playSeason(player: Player, rng: Rng) {
  const weeks = Array.from({ length: Math.ceil(DAYS / 7) }, (_, w) =>
    weekDays(new Date(Date.UTC(2026, 0, 5 + w * 7)).toISOString().slice(0, 10)))
  const days = weeks.flat().slice(0, DAYS)
  const history: QuestHistoryEntry[] = []
  const built = new Map<string, { level: BuildingLevel; days: Set<string>; quiz: boolean }>()
  for (const b of BUILDINGS.slice(0, ECONOMY_PHASE2.freeBuildings)) built.set(b.id, { level: 1, days: new Set(), quiz: false })
  const owned = new Map<string, Rank>([['orange_cat', 'D']])
  const decorations: string[] = []
  const opened: Record<EggType, number> = { building: 0, golden: 0 }
  const ranks: Rank[] = []
  let balance: number = ECONOMY.startingCoins
  let questCoins = 0
  let weeklyCoins = 0
  let goals = 0
  let missStreak = 0
  let upgrades = 0
  let bestDay = 0

  for (const week of weeks) {
    const passes = rng() < player.weeklyGoalChance
    const count = passes ? 5 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 3)
    const active = new Set(shuffle(week, rng).slice(0, count))
    let claimed = false
    let activeDays = 0
    const upgraded: string[] = []
    const quizTried = new Set<string>()

    for (const day of week.filter(d => days.includes(d))) {
      if (active.has(day)) {
        activeDays++
        const [min, max] = player.quests
        const total = min + Math.floor(rng() * (max - min + 1))
        for (let i = 0; i < total; i++) {
          const area = weighted(BUILDINGS.filter(b => built.has(b.id)), b => b.weight, rng).id
          const size = weighted(Object.keys(player.sizes) as QuestSize[], s => player.sizes[s], rng)
          const best = [...owned.values()].reduce((a, b) => (RANKS.indexOf(a) > RANKS.indexOf(b) ? a : b))
          const reward = assessQuestReward({
            questId: `${area}_${size}`, area, size, gameDay: day, history, catActive: true, companionBonus: companionBonus(best),
          })
          history.push({ quest_id: `${area}_${size}`, area, size, game_day: day, coins: reward.coins })
          built.get(area)!.days.add(day)
          balance += reward.coins
          questCoins += reward.coins
          bestDay = Math.max(bestDay, reward.capUsedAfter)
        }
        if (checkWeeklyGoal({ questDaysThisWeek: activeDays, weeklyGoal: ECONOMY.weeklyGoalDefault, alreadyClaimedThisWeek: claimed }).canClaim) {
          claimed = true
          goals++
          const box = pickWeeklyBoxReward({
            ownedDecorationIds: decorations, allDecorationIds: DECORATIONS.map(d => d.id),
          }, Math.floor(rng() * 1000))
          if (box.type === 'decoration') decorations.push(box.decorationId)
          const coins = ECONOMY.weeklyRewardCoins + (box.type === 'coins' ? box.coins : 0)
          balance += coins
          weeklyCoins += coins
        }
        const earned = (type: EggType) => type === 'golden'
          ? eggProgress(type, goals).eggs
          : [...built.values()].reduce((sum, b) => sum + eggProgress(type, b.days.size).eggs, 0)
        for (const type of ['building', 'golden'] as const) {
          while (opened[type] < earned(type)) {
            const hatched = hatchEgg(type, missStreak, ANIMALS, rng)
            missStreak = hatched.missStreak
            owned.set(hatched.animal.id, hatched.rank)
            ranks.push(hatched.rank)
            opened[type]++
          }
        }
        // Spends as soon as possible: the next building, then upgrades
        const nextBuilding = BUILDINGS.find(b => !built.has(b.id))
        if (nextBuilding) {
          const quote = quoteBuild({ alreadyBuilt: false, freeUsed: ECONOMY_PHASE2.freeBuildings, walletBalance: balance })
          if (quote.canBuild) {
            balance -= quote.price
            built.set(nextBuilding.id, { level: 1, days: new Set(), quiz: false })
          }
        }
        for (const b of BUILDINGS) {
          const row = built.get(b.id)
          if (!row || row.level === 3) continue
          if (row.level === 2 && !row.quiz && !quizTried.has(b.id)) {
            quizTried.add(b.id)
            row.quiz = rng() < QUIZ_PASS_CHANCE
          }
          const check = checkUpgrade({
            buildingId: b.id, targetLevel: row.level === 1 ? 2 : 3, difficulty: b.tier, walletBalance: balance,
            questDays: row.days.size, quizPassed: row.quiz, upgradesThisWeek: upgraded.length,
            buildingUpgradesThisWeek: upgraded.filter(id => id === b.id).length,
          })
          if (!check.canUpgrade) continue
          balance -= check.price
          row.level = row.level === 1 ? 2 : 3
          upgraded.push(b.id)
          upgrades++
        }
      }
    }
  }
  return {
    'เหรียญจากเควสต์ต่อวันปฏิทิน': questCoins / DAYS,
    'เหรียญรวมรางวัลสัปดาห์ต่อวัน': (questCoins + weeklyCoins) / DAYS,
    'เหรียญเควสต์วันที่ได้มากสุด': bestDay,
    'เหรียญคงเหลือวันที่ 66': balance,
    'เป้าสัปดาห์ที่ผ่าน': goals,
    'ไข่อาคาร': opened.building,
    'ไข่ทอง': opened.golden,
    'ชนิดสัตว์ที่มี (รวมแมวส้ม)': owned.size,
    'มีแรงค์ S อย่างน้อย 1 ตัว (สัดส่วน)': ranks.includes('S') ? 1 : 0,
    'อัปเกรดที่ทำได้': upgrades,
    'อาคารที่สร้าง': built.size,
    'อาคารเลเวล 3': [...built.values()].filter(b => b.level === 3).length,
  }
}

for (const player of PLAYERS) {
  const seasons = Array.from({ length: RUNS }, (_, i) => playSeason(player, seededRng(i + 1)))
  console.log(`\nผู้เล่น${player.name}: ${DAYS} วัน ${RUNS} รอบ (เฉลี่ย | ต่ำสุด 5% | สูงสุด 5%)`)
  for (const key of Object.keys(seasons[0]!) as (keyof (typeof seasons)[0])[]) {
    const values = seasons.map(s => s[key]).sort((a, b) => a - b)
    const mean = values.reduce((a, b) => a + b, 0) / RUNS
    console.log(`  ${key}: ${mean.toFixed(2)} | ${values[Math.floor(RUNS * 0.05)]!.toFixed(1)} | ${values[Math.floor(RUNS * 0.95)]!.toFixed(1)}`)
  }
  const worst = Math.max(...seasons.map(s => s['เหรียญเควสต์วันที่ได้มากสุด']))
  if (worst > ECONOMY.dailyCoinCap) throw new Error(`Daily cap broken: ${worst}`)
  console.log(`  วันที่ได้มากสุดจากทุกรอบ: ${worst} (เพดาน ${ECONOMY.dailyCoinCap})`)
}

console.log('\nสัดส่วนแรงค์จากไข่ 100,000 ใบ (ตาราง | สุ่มตามตาราง | เล่นจริงรวม pity)')
for (const type of ['building', 'golden'] as const) {
  const rng = seededRng(66)
  const plain: Rank[] = []
  const real: Rank[] = []
  let missStreak = 0
  for (let i = 0; i < 100_000; i++) {
    plain.push(rollRank(type, 0, rng))
    const hatched = hatchEgg(type, missStreak, ANIMALS, rng)
    missStreak = hatched.missStreak
    real.push(hatched.rank)
  }
  const share = (list: Rank[], r: Rank) => (list.filter(x => x === r).length / 1000).toFixed(2)
  console.log(`  ${type}: ${RANKS.map(r => `${r} ${ECONOMY_PHASE2.eggOdds[type][r]} | ${share(plain, r)} | ${share(real, r)}`).join('   ')}`)
}
