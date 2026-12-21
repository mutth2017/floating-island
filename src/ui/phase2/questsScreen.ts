import {
  bookBuilding, buildingDef, buildingRow, englishStreak, mainPickCount, previewReward, questBlock, questDef,
} from '../../app/game'
import { ECONOMY, ECONOMY_PHASE2 } from '../../config/economy'
import { BUILDINGS } from '../../data/buildings'
import { ALL_QUESTS, type QuestDef } from '../../data/quests'
import { canSelectQuest } from '../../engine/coins'
import { CARD_FACTS } from '../../engine/drugQuiz'
import type { DailyPick, DrugCardRow } from '../../storage/db'
import { openBookSheet } from '../bookSheet'
import type { AppContext } from '../context'
import { h, openSheet, progressBar, toast } from '../dom'
import { errorText } from '../messages'
import { bookCard, rewardText } from '../questScreen'
import { isFinished, openSubmitSheet } from '../submitSheet'
import { buildingPicture } from './buildingPicture'
import { createCardInputs, FACT_NAMES } from './evidenceFields'
import { chineseTopicNote, openQuestSubmitSheet } from './questSubmitSheet'

let selected = 'library'
/** Building shown the next time the quest screen is drawn. */
export const selectBuilding = (buildingId: string): void => { selected = buildingId }

export function renderTownQuests(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const built = BUILDINGS.filter(b => buildingRow(state, b.id))
  if (!built.some(b => b.id === selected)) selected = built[0]!.id
  const max = ECONOMY.maxQuestsPerDay
  const used = mainPickCount(state.picks)
  const building = buildingDef(selected)
  const quests = ALL_QUESTS.filter(q => q.area === selected)

  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'เควสต์วันนี้'),
    h('section', { class: 'card' },
      h('div', { class: 'row' },
        h('span', {}, 'เหรียญเควสต์วันนี้'),
        h('strong', {}, `${state.questCoinsToday}/${ECONOMY.dailyCoinCap}`)),
      progressBar(state.questCoinsToday, ECONOMY.dailyCoinCap, 'เหรียญเควสต์วันนี้'),
      h('p', { class: 'hint' }, `EXP ${state.exp}`)),

    state.picks.length > 0 && h('ul', { class: 'list picks' }, ...state.picks.map(p => pickCard(ctx, p))),

    h('section', {},
      h('h2', {}, canSelectQuest(used) ? `เลือกเควสต์ (ได้อีก ${max - used} รวมทุกอาคาร)` : `วันนี้เลือกครบ ${max} เควสต์แล้ว`),
      h('div', { class: 'building-tabs', role: 'group', 'aria-label': 'อาคาร' }, ...built.map(b => h('button', {
        class: 'building-tab', type: 'button', 'aria-pressed': String(b.id === selected),
        onclick: () => { selected = b.id; ctx.go('quests') },
      }, buildingPicture(ctx, b.id), b.name))),
      h('ul', { class: 'list' }, ...quests.map(def => questCard(ctx, def, canSelectQuest(used))))),

    building.uses === 'books' && bookSection(ctx),
    building.uses === 'drugCards' && cardSection(ctx),
    building.uses === 'language' && languageSection(ctx),
  )
}

function questCard(ctx: AppContext, def: QuestDef, placesLeft: boolean): HTMLElement {
  const block = questBlock(ctx.state, def, new Date())
  const reward = previewReward(ctx.state, def)
  const note = block ? blockText(ctx, def, block)
    : reward.areaForgotten ? `${rewardText(reward.coins)} (กลับมาแล้ว +20%)` : rewardText(reward.coins)
  return h('li', { class: 'card item' },
    buildingPicture(ctx, def.area),
    h('div', { class: 'grow' }, h('strong', {}, def.title), h('p', { class: 'hint' }, note)),
    h('button', {
      class: 'btn primary', type: 'button', disabled: block !== null || (!def.bonus && !placesLeft), 'aria-label': `เลือก ${def.title}`,
      onclick: () => ctx.act(() => ctx.game.pickQuest(def.id, new Date())),
    }, 'เลือก'))
}

function blockText(ctx: AppContext, def: QuestDef, block: NonNullable<ReturnType<typeof questBlock>>): string {
  switch (block) {
    case 'bonus_locked': return `เปิดเมื่อทำอังกฤษ ${ECONOMY_PHASE2.englishStreakDays} วันติด`
    case 'wrong_hour': return `ยืนยันได้ตอนเช้า ${def.hours!.from}:00 ถึง ${def.hours!.to}:00`
    case 'once_per_day': return 'วันนี้เลือกไปแล้ว'
    case 'cards_needed': return `ต้องมีการ์ดยาต่างกัน ${ECONOMY_PHASE2.drugQuizMinCards} ใบ ตอนนี้มี ${ctx.state.phase2!.drugCards.length}`
    case 'not_built': return 'สร้างอาคารก่อน'
  }
}

function pickCard(ctx: AppContext, pick: DailyPick): HTMLElement {
  const def = questDef(pick.questId)
  const done = ctx.state.quests.find(q => q.id === pick.doneQuestRowId)
  if (done) {
    return h('li', { class: 'card item done' },
      buildingPicture(ctx, def.area),
      h('div', { class: 'grow' },
        h('strong', {}, def.title), h('p', { class: 'hint' }, `${done.evidence_value} · ได้ ${done.coins} เหรียญ`)),
      h('span', { class: 'check', role: 'img', 'aria-label': 'ทำแล้ว' }, '✓'))
  }
  const send = () => {
    if (def.pagesRequired === 0) return openQuestSubmitSheet(ctx, pick)
    if (ctx.state.books.some(b => !isFinished(b) && bookBuilding(b) === def.area)) return openSubmitSheet(ctx, pick)
    toast('เพิ่มหนังสือที่อ่านก่อนนะครับ')
    openBookSheet(ctx, undefined, def.area)
  }
  return h('li', { class: 'card active' },
    h('div', { class: 'item' },
      buildingPicture(ctx, def.area),
      h('div', { class: 'grow' },
        h('strong', {}, def.title),
        h('p', { class: 'hint' }, rewardText(previewReward(ctx.state, def).coins)))),
    h('div', { class: 'row actions' },
      h('button', {
        class: 'btn quiet', type: 'button', 'aria-label': `เอา ${def.title} ออก`,
        onclick: () => ctx.act(() => ctx.game.unpickQuest(pick.id, new Date())),
      }, 'เอาออก'),
      h('button', { class: 'btn primary', type: 'button', onclick: send }, 'ส่งหลักฐาน')))
}

function bookSection(ctx: AppContext): HTMLElement {
  const area = selected
  const books = ctx.state.books.filter(b => bookBuilding(b) === area)
  return h('section', {},
    h('div', { class: 'row' },
      h('h2', {}, `หนังสือของ${buildingDef(area).name}`),
      h('button', { class: 'btn', type: 'button', onclick: () => openBookSheet(ctx, undefined, area) }, 'เพิ่มเล่ม')),
    books.length === 0
      ? h('p', { class: 'empty' }, 'ยังไม่มีหนังสือ เพิ่มเล่มที่กำลังอ่านอยู่ได้เลยครับ')
      : h('ul', { class: 'list' }, ...books.map(b => bookCard(ctx, b))))
}

function cardSection(ctx: AppContext): HTMLElement {
  const cards = ctx.state.phase2!.drugCards
  return h('section', {},
    h('div', { class: 'row' },
      h('h2', {}, `การ์ดยาของฉัน ${cards.length} ใบ`),
      h('button', { class: 'btn', type: 'button', onclick: () => openCardSheet(ctx) }, 'เพิ่มการ์ด')),
    cards.length === 0
      ? h('p', { class: 'empty' }, 'ยังไม่มีการ์ด ครบ 4 ใบแล้วทำควิซจากการ์ดตัวเองได้ครับ')
      : h('div', { class: 'list' }, ...cards.map(card => h('details', { class: 'notes' },
          h('summary', {}, card.name),
          h('div', {},
            ...CARD_FACTS.map(f => h('p', {}, h('strong', {}, `${FACT_NAMES[f]}: `), card[f])),
            h('div', { class: 'row actions' },
              h('button', { class: 'btn quiet', type: 'button', 'aria-label': `ลบ ${card.name}`, onclick: () => openCardDelete(ctx, card) }, 'ลบ'),
              h('button', { class: 'btn', type: 'button', 'aria-label': `แก้ไข ${card.name}`, onclick: () => openCardSheet(ctx, card) }, 'แก้ไข')))))))
}

function openCardDelete(ctx: AppContext, card: DrugCardRow): void {
  const sheet = openSheet('ลบการ์ดนี้ไหม')
  const left = ctx.state.phase2!.drugCards.length - 1
  const need = ECONOMY_PHASE2.drugQuizMinCards
  const remove = async () => {
    if (!await ctx.act(() => ctx.game.deleteDrugCard(card.id))) return
    sheet.close()
    toast('ลบการ์ดแล้วครับ')
  }
  sheet.body.append(h('div', { class: 'form' },
    h('p', {}, `การ์ด “${card.name}” จะหายไปและย้อนกลับไม่ได้ เหรียญและเควสต์ที่ทำไปแล้วยังอยู่ครบ`),
    left < need && h('p', { class: 'note' }, `จะเหลือ ${left} ใบ ควิซจะกลับมาทำได้เมื่อมีการ์ดต่างกันครบ ${need} ใบ`),
    h('button', { class: 'btn primary wide', type: 'button', onclick: remove }, 'ลบการ์ด'),
    h('button', { class: 'btn quiet', type: 'button', onclick: () => sheet.close() }, 'ยกเลิก')))
}

function openCardSheet(ctx: AppContext, card?: DrugCardRow): void {
  const sheet = openSheet(card ? 'แก้ไขการ์ดยา' : 'เพิ่มการ์ดยา')
  const inputs = createCardInputs(card)
  const error = h('p', { class: 'form-error', role: 'alert' })
  const submit = async (event: Event) => {
    event.preventDefault()
    try {
      await ctx.game.saveDrugCard({ ...inputs.read(), id: card?.id }, new Date())
    } catch (e) {
      error.textContent = errorText(e)
      return
    }
    sheet.close()
    toast('บันทึกการ์ดแล้วครับ')
    await ctx.refresh()
  }
  sheet.body.append(h('form', { class: 'form', novalidate: true, onsubmit: submit }, inputs.element, error,
    h('button', { class: 'btn primary wide', type: 'submit' }, 'บันทึก')))
}

function languageSection(ctx: AppContext): HTMLElement {
  const { days } = englishStreak(ctx.state)
  const need = ECONOMY_PHASE2.englishStreakDays
  return h('section', { class: 'card' },
    h('h2', {}, `อังกฤษติดกัน ${days} วัน`),
    progressBar(Math.min(days, need), need, 'อังกฤษติดกัน'),
    h('p', { class: 'hint' }, `ครบ ${need} วันติด เปิดเควสต์เสริม พลาดวันไหนก็แค่เริ่มนับใหม่ ไม่เสียอะไร`),
    chineseTopicNote(ctx))
}
