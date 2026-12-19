// Locked numbers — never change without asking Mut. Source of truth: SPEC.md
export const ECONOMY = {
  startingCoins: 100,
  questCoins: { tiny: 5, small: 10, mid: 30, big: 60 } as const,
  halvingThreshold: 3,       // ครั้งที่ 3 ขึ้นไปของเควสต์เดิมในวันเดียว → ครึ่งเดียว
  forgottenBonus: 1.20,      // +20% ถ้าไม่ได้ทำด้านนั้น 5 วันขึ้นไป
  catBonus: 1.05,            // +5% แมวส้มพาเดิน (แรงค์ D)
  dailyCoinCap: 150,         // เพดานเหรียญจากเควสต์ต่อวัน (รวมโบนัส)
  weeklyGoalDefault: 5,
  weeklyGoalMin: 3,
  weeklyGoalMax: 7,
  weeklyRewardCoins: 100,    // ไม่นับในเพดานวัน
  maxQuestsPerDay: 3,
  dayBoundaryHour: 4,        // 04:00 เวลาในเครื่อง = เริ่มวันใหม่
} as const
