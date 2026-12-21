import { companionId, mainPickCount } from '../../app/game'
import { ECONOMY } from '../../config/economy'
import { getGreeting } from '../../scene/greetings'
import { animalPicture } from '../../scene/animalPictures'
import { backupOverdue, exportData } from '../backup'
import type { AppContext } from '../context'
import { h, progressBar } from '../dom'
import { icon } from './icons'

/** Today at a glance, under the island. */
export function renderHome(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const max = ECONOMY.maxQuestsPerDay
  const done = mainPickCount(state.picks.filter(p => p.doneQuestRowId))
  const waiting = state.picks.some(p => !p.doneQuestRowId)
  const areasToday = state.quests.filter(q => q.game_day === state.gameDay).map(q => q.area)
  const overdue = backupOverdue(ctx)
  return h('section', { class: 'journey', 'aria-label': 'วันนี้' },
    h('h2', { class: 'journey-title' }, icon('compass'), 'การเดินทางวันนี้'),
    overdue === null
      ? h('p', { class: 'journey-greeting' }, getGreeting(new Date(), areasToday, state.phase2!.buildings.length > 1))
      : h('button', { class: 'journey-backup', type: 'button', onclick: () => exportData(ctx) },
          `ไม่ได้สำรองข้อมูลมา ${overdue} วัน แตะเพื่อเก็บไว้`),
    h('div', { class: 'journey-row' },
      h('div', { class: 'journey-stats' },
        h('div', { class: 'row' }, h('span', {}, 'เควสต์'), h('strong', {}, `${done}/${max}`)),
        h('div', { class: 'medal-bar' },
          progressBar(done, max, 'เควสต์วันนี้'),
          ...Array.from({ length: max }, (_, i) => {
            const medal = icon('star', i < done ? 'medal' : 'medal off')
            medal.style.left = `${((i + 1) / max) * 100}%`
            return medal
          })),
        h('div', { class: 'row' }, h('span', {}, 'เหรียญวันนี้'),
          h('strong', { class: 'amount' }, icon('coin'), `${state.questCoinsToday}/${ECONOMY.dailyCoinCap}`))),
      h('button', { class: 'btn primary journey-go', type: 'button', onclick: () => ctx.go('quests') },
        icon('map'), waiting ? 'ทำเควสต์ต่อ' : done >= max ? 'ดูเควสต์' : 'เริ่มเควสต์')))
}

/** The animal that walks along is happy too. Shown above the coins when a quest is done. */
export function renderCheer(ctx: AppContext): HTMLElement {
  const src = animalPicture(companionId(ctx.state))
  return h('div', { class: 'cheer', 'aria-hidden': 'true' },
    ...Array.from({ length: 14 }, (_, i) => {
      const bit = h('i')
      bit.style.cssText = `--x:${(i * 37) % 100}%;--y:${(i * 53) % 120}px;--turn:${(i * 71) % 360}deg;--wait:${(i % 5) * 0.09}s;--hue:${(i * 67) % 360}`
      return bit
    }),
    src && h('img', { src, alt: '' }))
}
