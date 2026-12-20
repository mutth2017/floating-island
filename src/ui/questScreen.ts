import { ECONOMY } from '../config/economy'
import { previewReward, questDef } from '../app/game'
import { QUEST_DEFS } from '../data/quests'
import { canSelectQuest } from '../engine/coins'
import type { BookRow, DailyPick } from '../storage/db'
import { openBookSheet } from './bookSheet'
import type { AppContext } from './context'
import { h, progressBar, toast } from './dom'
import { isFinished, openSubmitSheet } from './submitSheet'

export function renderQuests(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const max = ECONOMY.maxQuestsPerDay

  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'เควสต์วันนี้'),
    h('section', { class: 'card' },
      h('div', { class: 'row' },
        h('span', {}, 'เหรียญเควสต์วันนี้'),
        h('strong', {}, `${state.questCoinsToday}/${ECONOMY.dailyCoinCap}`)),
      progressBar(state.questCoinsToday, ECONOMY.dailyCoinCap, 'เหรียญเควสต์วันนี้'),
      h('p', { class: 'hint' }, `EXP ห้องสมุด ${state.exp}`)),

    state.picks.length === 0
      ? h('p', { class: 'empty' }, 'ยังไม่ได้เลือกเควสต์ เลือกอันเล็กๆ สักอันก่อนก็ได้ครับ')
      : h('ul', { class: 'list' }, ...state.picks.map(p => pickCard(ctx, p))),

    canSelectQuest(state.picks.length)
      ? h('section', {},
          h('h2', {}, `เลือกเควสต์ (ได้อีก ${max - state.picks.length})`),
          h('ul', { class: 'list' }, ...QUEST_DEFS.map(def => h('li', { class: 'card item' },
            h('div', { class: 'grow' },
              h('strong', {}, def.title),
              h('p', { class: 'hint' }, rewardText(previewReward(state, def).coins))),
            h('button', {
              class: 'btn', type: 'button', 'aria-label': `เลือก ${def.title}`,
              onclick: () => ctx.act(() => ctx.game.pickQuest(def.id, new Date())),
            }, 'เลือก')))))
      : h('p', { class: 'hint center' }, `วันนี้เลือกครบ ${max} เควสต์แล้ว`),

    h('section', {},
      h('div', { class: 'row' },
        h('h2', {}, 'หนังสือของฉัน'),
        h('button', { class: 'btn', type: 'button', onclick: () => openBookSheet(ctx) }, 'เพิ่มเล่ม')),
      state.books.length === 0
        ? h('p', { class: 'empty' }, 'ยังไม่มีหนังสือ เพิ่มเล่มที่กำลังอ่านอยู่ได้เลยครับ')
        : h('ul', { class: 'list' }, ...state.books.map(b => bookCard(ctx, b)))),
  )
}

export const rewardText = (coins: number) =>
  coins > 0 ? `ได้ ${coins} เหรียญ` : 'เหรียญวันนี้เต็มแล้ว ยังได้ EXP'

function pickCard(ctx: AppContext, pick: DailyPick): HTMLElement {
  const def = questDef(pick.questId)
  const done = ctx.state.quests.find(q => q.id === pick.doneQuestRowId)
  if (done) {
    return h('li', { class: 'card item done' },
      h('div', { class: 'grow' },
        h('strong', {}, def.title),
        h('p', { class: 'hint' }, `${done.evidence_value} ได้ ${done.coins} เหรียญ`)),
      h('span', { class: 'check', role: 'img', 'aria-label': 'ทำแล้ว' }, '✓'))
  }
  const send = () => {
    if (ctx.state.books.some(b => !isFinished(b))) return openSubmitSheet(ctx, pick)
    toast('เพิ่มหนังสือที่อ่านก่อนนะครับ')
    openBookSheet(ctx)
  }
  return h('li', { class: 'card active' },
    h('strong', {}, def.title),
    h('p', { class: 'hint' }, rewardText(previewReward(ctx.state, def).coins)),
    h('div', { class: 'row actions' },
      h('button', {
        class: 'btn quiet', type: 'button', 'aria-label': `เอา ${def.title} ออก`,
        onclick: () => ctx.act(() => ctx.game.unpickQuest(pick.id, new Date())),
      }, 'เอาออก'),
      h('button', { class: 'btn primary', type: 'button', onclick: send }, 'ส่งหลักฐาน')))
}

export function bookCard(ctx: AppContext, book: BookRow): HTMLElement {
  return h('li', { class: 'card item' },
    h('div', { class: 'grow' },
      h('strong', {}, book.title),
      h('p', { class: 'hint' }, isFinished(book)
        ? `จบเล่มแล้ว ${book.totalPages} หน้า`
        : `ถึงหน้า ${book.lastReadPage} จาก ${book.totalPages}`),
      progressBar(book.lastReadPage, book.totalPages, `ความคืบหน้า ${book.title}`)),
    h('button', {
      class: 'btn quiet', type: 'button', 'aria-label': `แก้ไข ${book.title}`,
      onclick: () => openBookSheet(ctx, book),
    }, 'แก้ไข'))
}
