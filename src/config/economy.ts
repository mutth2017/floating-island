// Locked numbers — never change without asking Mut. Source of truth: SPEC.md
export const ECONOMY = {
  startingCoins: 100,
  questCoins: { tiny: 5, small: 10, mid: 30, big: 60 } as const,
  halvingThreshold: 3,       // 3rd+ repetition of same quest in one game day → halve
  forgottenBonus: 1.20,      // +20% if area not touched for 5+ game days
  forgottenDays: 5,
  catBonus: 1.05,            // +5% when cat is walking (rank D)
  dailyCoinCap: 150,         // daily cap from quests (incl. bonuses); weekly reward is exempt
  weeklyGoalDefault: 5,
  weeklyGoalMin: 3,
  weeklyGoalMax: 7,
  weeklyRewardCoins: 100,    // does NOT count against daily cap
  weeklyRewardBoxCoins: 30,  // when all decorations already owned
  maxQuestsPerDay: 3,
  dayBoundaryHour: 4,        // new game day starts at 04:00 local time
  weeklyUpgradeLimit: 2,     // max total upgrades across all buildings per week
  buildingWeeklyUpgradeLimit: 1, // max upgrades per building per week
  libraryUpgrade: {
    hard:   { lv2: { price: 150, questDays:  6 }, lv3: { price: 400, questDays: 15, quizPassRate: 0.60 } },
    medium: { lv2: { price: 200, questDays:  8 }, lv3: { price: 500, questDays: 20, quizPassRate: 0.70 } },
    easy:   { lv2: { price: 250, questDays: 10 }, lv3: { price: 600, questDays: 25, quizPassRate: 0.80 } },
  } as const,
} as const

// Phase 2. LOCKED = decided by Mut. PROPOSED = suggestion, may be tuned. Source: SPEC-เฟส2.md
export const ECONOMY_PHASE2 = {
  freeBuildings: 3,          // LOCKED: the library counts as one of them
  buildPrice: 250,           // LOCKED
  tierQuota: { hard: 2, medium: 3, easy: 3 } as const, // LOCKED
  drugQuizMinCards: 4,       // LOCKED
  englishStreakDays: 3,      // LOCKED: days in a row that open the bonus quest
} as const
