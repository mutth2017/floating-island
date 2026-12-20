import { ECONOMY } from '../../config/economy'
import { openBoxSheet } from '../boxSheet'
import type { AppContext } from '../context'
import { h, progressBar } from '../dom'
import { DAY_NAMES, sundaySummary } from '../weekScreen'
import { icon } from './icons'

/** The meadow is drawn in a 360 x 400 box; the stones stand on the path. */
const WIDTH = 360
const HEIGHT = 400
const STONES = [[50, 350], [145, 338], [243, 314], [300, 250], [212, 214], [112, 196], [84, 124]] as const
const GIFT = [232, 92] as const

type Point = readonly [number, number]

/** Smooth line through all points */
function pathThrough(points: readonly Point[]): string {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]!
  let d = `M${points[0]!.join(' ')}`
  for (let i = 0; i + 1 < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`
  }
  return d
}

function meadow(): HTMLElement {
  const path = pathThrough([[-30, 362], ...STONES, GIFT])
  const flowers = [[24, 250], [336, 344], [190, 276], [330, 176], [30, 168], [160, 378], [270, 150]]
    .map(([x, y]) => `<g transform="translate(${x} ${y})"><g fill="#fff"><circle cx="0" cy="-4" r="3"/><circle cx="4" cy="0" r="3"/><circle cx="0" cy="4" r="3"/><circle cx="-4" cy="0" r="3"/></g><circle r="2.400" fill="#f7b733"/></g>`).join('')
  const bushes = [[8, 110, 26], [40, 96, 20], [344, 108, 28], [310, 92, 18], [352, 300, 20], [6, 300, 18]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6ea847"/><circle cx="${x! - r! / 4}" cy="${y! - r! / 4}" r="${r! * 0.66}" fill="#86bd57"/>`).join('')
  const el = h('div', { class: 'meadow', 'aria-hidden': 'true' })
  el.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" focusable="false">
    <rect width="360" height="400" fill="#a5d8f0"/>
    <path d="M0 88c60-40 110-30 170-10s130-34 190-8v330H0z" fill="#b7d982"/>
    <path d="M0 120c80-26 150 0 220-8s100-20 140-8v296H0z" fill="#9ccb62"/>
    ${bushes}
    <path d="${path}" fill="none" stroke="#c99f5f" stroke-width="54" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${path}" fill="none" stroke="#efd39a" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
    ${flowers}</svg>`
  return el
}

function place<T extends HTMLElement>(el: T, [x, y]: Point): T {
  el.style.left = `${(x / WIDTH) * 100}%`
  el.style.top = `${(y / HEIGHT) * 100}%`
  return el
}

export function renderTownWeek(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const { weekSummary: week } = state
  const goal = state.settings.weeklyGoal
  const box = state.unopenedBoxes[0]

  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'สัปดาห์นี้'),
    h('section', { class: 'card' },
      h('div', { class: 'row' }, h('h2', {}, 'เป้าสัปดาห์'), h('strong', {}, `${week.questDays}/${goal} วัน`)),
      progressBar(Math.min(week.questDays, goal), goal, 'เป้าสัปดาห์'),
      h('p', { class: 'hint' }, state.weeklyClaimed
        ? `ถึงเป้าแล้ว ได้ ${ECONOMY.weeklyRewardCoins} เหรียญกับกล่อง 1 กล่องเรียบร้อย`
        : `ครบเป้าได้ ${ECONOMY.weeklyRewardCoins} เหรียญ กับกล่องรางวัล 1 กล่อง`)),

    h('div', { class: 'week-path' }, meadow(),
      h('ol', {}, ...week.days.map((day, i) => {
        const done = day.questCount > 0
        const status = done ? `ทำแล้ว ${day.questCount} เควสต์` : day.isToday ? 'วันนี้' : ''
        return place(h('li', { class: `stone${done ? ' done-day' : ''}${day.isToday ? ' today' : ''}` },
          h('span', { class: 'stone-top', 'aria-hidden': 'true' }, done ? '✓' : DAY_NAMES[i]![0]),
          h('span', { class: 'stone-name', 'aria-hidden': 'true' }, day.isToday ? 'วันนี้' : DAY_NAMES[i]![1]),
          h('span', { class: 'sr-only' }, `วัน${DAY_NAMES[i]![1]} ${status}`)), STONES[i]!)
      })),
      place(box
        ? h('button', { class: 'week-gift ready', type: 'button', onclick: () => openBoxSheet(ctx, box.id) },
            icon('gift'), h('strong', {}, state.unopenedBoxes.length > 1 ? `เปิดกล่อง (${state.unopenedBoxes.length})` : 'เปิดกล่อง'))
        : h('div', { class: 'week-gift' }, icon('gift'), h('strong', {}, 'กล่องรางวัล')), GIFT)),
    h('p', { class: 'hint center' }, 'วันใหม่ในเกมเริ่มตี 4'),
    state.gameDay === state.week.weekEnd && sundaySummary(week),
  )
}
