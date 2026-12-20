import { ECONOMY } from '../config/economy'
import type { AppContext } from './context'
import { openBoxSheet } from './boxSheet'
import { h, progressBar } from './dom'

export const DAY_NAMES = [
  ['จ', 'จันทร์'], ['อ', 'อังคาร'], ['พ', 'พุธ'], ['พฤ', 'พฤหัสบดี'],
  ['ศ', 'ศุกร์'], ['ส', 'เสาร์'], ['อา', 'อาทิตย์'],
] as const

export function renderWeek(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const { weekSummary: week } = state
  const goal = state.settings.weeklyGoal
  const isSunday = state.gameDay === state.week.weekEnd

  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'สัปดาห์นี้'),

    ...state.unopenedBoxes.map(box => h('button', {
      class: 'card gift-card', type: 'button', onclick: () => openBoxSheet(ctx, box.id),
    },
      h('span', { class: 'gift-icon', 'aria-hidden': 'true' }, '🎁'),
      h('span', { class: 'grow' }, h('strong', {}, 'มีกล่องรางวัลรออยู่'), h('span', { class: 'hint' }, 'แตะเพื่อเปิด')))),

    h('section', { class: 'card' },
      h('ol', { class: 'days' }, ...week.days.map((day, i) => {
        const done = day.questCount > 0
        const status = done ? `ทำแล้ว ${day.questCount} เควสต์` : day.isToday ? 'วันนี้' : ''
        return h('li', { class: `day${done ? ' day-done' : ''}${day.isToday ? ' day-today' : ''}` },
          h('span', { class: 'day-name', 'aria-hidden': 'true' }, DAY_NAMES[i]![0]),
          h('span', { class: 'day-dot', 'aria-hidden': 'true' }, done ? '✓' : String(Number(day.gameDay.slice(8)))),
          h('span', { class: 'sr-only' }, `วัน${DAY_NAMES[i]![1]} ${status}`))
      })),
      h('p', { class: 'hint' }, 'วันใหม่ในเกมเริ่มตี 4')),

    h('section', { class: 'card' },
      h('div', { class: 'row' },
        h('h2', {}, 'เป้าสัปดาห์'),
        h('strong', {}, `${week.questDays}/${goal} วัน`)),
      progressBar(Math.min(week.questDays, goal), goal, 'เป้าสัปดาห์'),
      h('p', { class: 'hint' }, state.weeklyClaimed
        ? `ถึงเป้าแล้ว ได้ ${ECONOMY.weeklyRewardCoins} เหรียญกับกล่อง 1 กล่องเรียบร้อย`
        : `ครบเป้าได้ ${ECONOMY.weeklyRewardCoins} เหรียญ กับกล่องรางวัล 1 กล่อง`)),

    isSunday && sundaySummary(week),
  )
}

export function sundaySummary(week: AppContext['state']['weekSummary']): HTMLElement {
  return h('section', { class: 'card done' },
    h('h2', {}, 'สรุปสัปดาห์'),
    week.questDays === 0
      ? h('p', {}, 'สัปดาห์นี้ได้พักเต็มที่ สัปดาห์ใหม่เริ่มพรุ่งนี้ครับ')
      : h('dl', { class: 'stats' },
          stat('อ่าน', week.pages, 'หน้า'),
          stat('ทำเควสต์', week.questDays, 'วัน'),
          stat('ได้', week.coins, 'เหรียญ')))
}

function stat(label: string, value: number, unit: string): HTMLElement {
  return h('div', {}, h('dt', {}, label), h('dd', {}, h('strong', {}, value.toLocaleString('th-TH')), ` ${unit}`))
}
