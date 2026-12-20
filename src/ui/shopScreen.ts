import { purchaseCheck, quizStatus, upgradePlan, type UpgradePlan } from '../app/game'
import { SHOP_ITEMS, type ShopItemDef } from '../data/shopItems'
import { quizPassScore } from '../engine/quiz'
import { LIBRARY_QUIZ } from '../data/quizQuestions'
import type { AppContext } from './context'
import { h, progressBar, toast } from './dom'
import { openQuizSheet } from './quizSheet'

const ITEM_ICONS: Record<string, string> = { cat_treat: '🐟', bench: '🪑', lamp: '💡', flower_tree: '🌸' }

export function renderShop(ctx: AppContext): HTMLElement {
  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'ร้านบนเกาะ'),
    upgradeCard(ctx),
    h('section', {},
      h('h2', {}, 'ของใช้และของตกแต่ง'),
      h('ul', { class: 'list' }, ...SHOP_ITEMS.map(item => itemCard(ctx, item)))),
  )
}

export function itemCard(ctx: AppContext, item: ShopItemDef): HTMLElement {
  const check = purchaseCheck(ctx.state, item)
  const buy = async (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement
    button.disabled = true
    const ok = await ctx.act(() => ctx.game.buyItem(item.id, new Date()))
    if (!ok) {
      button.disabled = false
      return
    }
    ctx.go('island')
    if (item.type === 'decoration') {
      ctx.scene?.showDecoration(item.id)
      toast(`วาง${item.name}บนเกาะแล้ว`)
    } else {
      ctx.scene?.makeCatHappy()
      toast('แมวส้มกินขนมหมดเลย ดีใจใหญ่')
    }
  }
  const status = check.alreadyOwned
    ? 'อยู่บนเกาะแล้ว'
    : check.coinsMissing > 0
      ? `${item.price} เหรียญ ขาดอีก ${check.coinsMissing}`
      : `${item.price} เหรียญ`
  return h('li', { class: check.alreadyOwned ? 'card item done' : 'card item' },
    h('span', { class: 'item-icon', 'aria-hidden': 'true' }, ITEM_ICONS[item.id]),
    h('div', { class: 'grow' }, h('strong', {}, item.name), h('p', { class: 'hint' }, status)),
    check.alreadyOwned
      ? h('span', { class: 'check', 'aria-hidden': 'true' }, '✓')
      : h('button', {
          class: 'btn', type: 'button', disabled: !check.canBuy, 'aria-label': `ซื้อ ${item.name}`, onclick: buy,
        }, 'ซื้อ'))
}

function upgradeCard(ctx: AppContext): HTMLElement {
  const { state } = ctx
  const plan = upgradePlan(state)
  if (!plan) {
    return h('section', { class: 'card done' },
      h('h2', {}, 'ห้องสมุดเลเวล 3'),
      h('p', {}, 'ห้องสมุดสวยที่สุดแล้ว ขอบคุณทุกหน้าที่อ่านมาครับ'))
  }
  const upgrade = async (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement
    button.disabled = true
    if (!await ctx.act(() => ctx.game.upgradeLibrary(new Date()))) {
      button.disabled = false
      return
    }
    ctx.go('island')
    ctx.scene?.celebrateUpgrade()
    toast(`ห้องสมุดขึ้นเป็นเลเวล ${plan.targetLevel} แล้ว!`)
  }
  return h('section', { class: 'card' },
    h('h2', {}, `อัปเกรดห้องสมุดเป็นเลเวล ${plan.targetLevel}`),
    h('ul', { class: 'needs' }, ...needRows(ctx, plan)),
    h('button', { class: 'btn primary wide', type: 'button', disabled: !plan.canUpgrade, onclick: upgrade },
      `อัปเกรด ใช้ ${plan.price} เหรียญ`))
}

function needRows(ctx: AppContext, plan: UpgradePlan): HTMLElement[] {
  const { needs } = plan
  const { state } = ctx
  const row = (ok: boolean, text: string, extra?: HTMLElement | false) =>
    h('li', { class: ok ? 'need ok' : 'need' },
      h('span', { class: 'need-mark', role: 'img', 'aria-label': ok ? 'ครบแล้ว' : 'ยังไม่ครบ' }, ok ? '✓' : '○'),
      h('div', { class: 'grow' }, h('span', {}, text), extra))

  const rows = [
    row(needs.questDaysMissing === 0,
      needs.questDaysMissing === 0
        ? `อ่านหนังสือครบ ${plan.questDaysRequired} วันแล้ว`
        : `อีก ${needs.questDaysMissing} วันที่อ่านหนังสือ (${plan.questDays}/${plan.questDaysRequired})`,
      needs.questDaysMissing > 0 && progressBar(plan.questDays, plan.questDaysRequired, 'วันที่อ่านหนังสือ')),
    row(needs.coinsMissing === 0,
      needs.coinsMissing === 0 ? 'เหรียญพอแล้ว' : `ขาดอีก ${needs.coinsMissing} เหรียญ`,
      needs.coinsMissing > 0 && progressBar(state.balance, plan.price, 'เหรียญที่มี')),
  ]
  if (plan.targetLevel === 3) {
    const status = quizStatus(state)
    const pass = quizPassScore(LIBRARY_QUIZ.length, state.settings.libraryDifficulty)
    rows.push(row(status === 'passed',
      status === 'passed' ? 'ผ่านแบบฝึกแล้ว'
        : status === 'available' ? `ผ่านแบบฝึก ${pass} จาก ${LIBRARY_QUIZ.length} ข้อ`
        : 'แบบฝึกเปิดให้ลองใหม่วันจันทร์ที่จะถึง ไม่เสียเหรียญ',
      status === 'available' && h('button', { class: 'btn', type: 'button', onclick: () => openQuizSheet(ctx) }, 'ทำแบบฝึก')))
  }
  if (needs.waitForNextWeek) rows.push(row(false, 'สัปดาห์นี้อัปเกรดไปแล้ว อัปเกรดต่อได้วันจันทร์ที่จะถึง'))
  return rows
}
