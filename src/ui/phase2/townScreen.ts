import {
  buildingDef, buildingRow, buildQuote, quizQuestions, quizStatus, tierOf, upgradePlan, type UpgradePlan,
} from '../../app/game'
import { BUILDINGS, type BuildingDef } from '../../data/buildings'
import { SHOP_ITEMS } from '../../data/shopItems'
import { quizPassScore } from '../../engine/quiz'
import type { AppContext } from '../context'
import { h, openSheet, progressBar, toast } from '../dom'
import { openQuizSheet } from '../quizSheet'
import { itemCard } from '../shopScreen'
import { buildingPicture } from './buildingPicture'
import { icon } from './icons'
import { openTierSheet, TIER_NAMES } from './tierSheet'

export function renderTown(ctx: AppContext): HTMLElement {
  const built = BUILDINGS.filter(b => buildingRow(ctx.state, b.id))
  const plots = BUILDINGS.filter(b => !buildingRow(ctx.state, b.id))
  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'เมืองของฉัน'),
    h('section', {},
      h('div', { class: 'row' },
        h('h2', {}, `อาคาร ${built.length}/${BUILDINGS.length}`),
        h('button', { class: 'btn', type: 'button', onclick: () => openTierSheet(ctx) }, 'จัดระดับ')),
      h('ul', { class: 'town-grid' }, ...built.map(b => builtCard(ctx, b)))),
    plots.length > 0 && h('section', {},
      h('h2', {}, 'แปลงว่าง'),
      h('p', { class: 'hint' }, freeText(ctx)),
      h('ul', { class: 'town-grid' }, ...plots.map(b => plotCard(ctx, b)))),
    h('section', {},
      h('h2', {}, 'ของใช้และของตกแต่ง'),
      h('ul', { class: 'list' }, ...SHOP_ITEMS.map(item => itemCard(ctx, item)))),
  )
}

function freeText(ctx: AppContext): string {
  const { freeLeft, price } = buildQuote(ctx.state, '')!
  return freeLeft > 0 ? `เลือกสร้างฟรีได้อีก ${freeLeft} หลัง` : `สร้างหลังละ ${price} เหรียญ`
}

function builtCard(ctx: AppContext, b: BuildingDef): HTMLElement {
  const row = buildingRow(ctx.state, b.id)!
  const plan = upgradePlan(ctx.state, b.id)
  return h('li', { class: plan?.canUpgrade ? 'card town-card active' : 'card town-card' },
    buildingPicture(ctx, b.id, 'wide'),
    h('strong', {}, `${b.name} Lv.${row.level}`),
    h('span', { class: `tier tier-${tierOf(ctx.state, b.id)}` }, TIER_NAMES[tierOf(ctx.state, b.id)]),
    plan
      ? progressBar(Math.min(plan.questDays, plan.questDaysRequired), plan.questDaysRequired, 'วันที่ทำเควสต์')
      : h('p', { class: 'hint' }, 'สวยที่สุดแล้ว'),
    plan && h('p', { class: 'hint' }, plan.canUpgrade ? 'อัปเกรดได้แล้ว!' : `ทำไปแล้ว ${plan.questDays}/${plan.questDaysRequired} วัน`),
    h('button', {
      class: plan?.canUpgrade ? 'btn primary' : 'btn', type: 'button', 'aria-label': `${plan?.canUpgrade ? 'อัปเกรด' : 'ดู'}${b.name}`,
      onclick: () => openBuildingSheet(ctx, b.id),
    }, ...(plan?.canUpgrade ? ['อัปเกรด ', icon('coin'), String(plan.price)] : ['ดู'])))
}

function plotCard(ctx: AppContext, b: BuildingDef): HTMLElement {
  const quote = buildQuote(ctx.state, b.id)!
  return h('li', { class: 'card town-card blueprint' },
    buildingPicture(ctx, b.id, 'wide'),
    h('strong', {}, b.name),
    h('p', { class: 'hint' }, quote.coinsMissing > 0 ? `${b.about} · ขาดอีก ${quote.coinsMissing} เหรียญ` : b.about),
    h('button', {
      class: 'btn primary', type: 'button', disabled: !quote.canBuild, 'aria-label': `สร้าง${b.name}`,
      onclick: () => openBuildingSheet(ctx, b.id),
    }, ...(quote.price === 0 ? ['สร้างฟรี'] : ['สร้าง ', icon('coin'), String(quote.price)])))
}

/** Build, inspect or upgrade one building. */
export function openBuildingSheet(ctx: AppContext, buildingId: string): void {
  const b = buildingDef(buildingId)
  const row = buildingRow(ctx.state, buildingId)
  const sheet = openSheet(row ? `${b.name} เลเวล ${row.level}` : `สร้าง${b.name}`)

  const act = (action: () => Promise<void>, message: string) => async (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement
    button.disabled = true
    if (!await ctx.act(action)) {
      button.disabled = false
      return
    }
    sheet.close()
    ctx.go('island')
    ctx.scene?.celebrateUpgrade(buildingId)
    toast(message)
  }

  sheet.body.append(h('div', { class: row ? 'sheet-pic' : 'sheet-pic blueprint' }, buildingPicture(ctx, buildingId, 'wide')))
  if (!row) {
    const quote = buildQuote(ctx.state, buildingId)!
    sheet.body.append(h('div', { class: 'form' },
      h('p', {}, b.about),
      h('p', { class: 'hint' }, quote.price === 0
        ? `ใช้สิทธิ์สร้างฟรี (เหลือ ${quote.freeLeft} หลัง)`
        : quote.coinsMissing > 0 ? `ราคา ${quote.price} เหรียญ ขาดอีก ${quote.coinsMissing}` : `ราคา ${quote.price} เหรียญ`),
      h('button', {
        class: 'btn primary wide', type: 'button', disabled: !quote.canBuild,
        onclick: act(() => ctx.game.build(buildingId, new Date()), `สร้าง${b.name}แล้ว!`),
      }, quote.price === 0 ? 'สร้างฟรี' : `สร้าง ใช้ ${quote.price} เหรียญ`)))
    return
  }
  const plan = upgradePlan(ctx.state, buildingId)
  sheet.body.append(h('div', { class: 'form' },
    ...(plan
      ? [
          h('p', { class: 'label' }, `อัปเกรดเป็นเลเวล ${plan.targetLevel}`),
          h('ul', { class: 'needs' }, ...needRows(ctx, buildingId, plan, () => sheet.close())),
          h('button', {
            class: 'btn primary wide', type: 'button', disabled: !plan.canUpgrade,
            onclick: act(() => ctx.game.upgradeBuilding(buildingId, new Date()), `${b.name}ขึ้นเป็นเลเวล ${plan.targetLevel} แล้ว!`),
          }, `อัปเกรด ใช้ ${plan.price} เหรียญ`),
        ]
      : [h('p', {}, `${b.name}สวยที่สุดแล้ว ขอบคุณทุกวันที่ทำมาครับ`)])))
}

function needRows(ctx: AppContext, buildingId: string, plan: UpgradePlan, closeSheet: () => void): HTMLElement[] {
  const { needs } = plan
  const row = (ok: boolean, text: string, extra?: HTMLElement | false) =>
    h('li', { class: ok ? 'need ok' : 'need' },
      h('span', { class: 'need-mark', role: 'img', 'aria-label': ok ? 'ครบแล้ว' : 'ยังไม่ครบ' }, ok ? '✓' : '○'),
      h('div', { class: 'grow' }, h('span', {}, text), extra))

  const rows = [
    row(needs.questDaysMissing === 0,
      needs.questDaysMissing === 0
        ? `ทำเควสต์ครบ ${plan.questDaysRequired} วันแล้ว`
        : `อีก ${needs.questDaysMissing} วันที่ทำเควสต์ (${plan.questDays}/${plan.questDaysRequired})`,
      needs.questDaysMissing > 0 && progressBar(plan.questDays, plan.questDaysRequired, 'วันที่ทำเควสต์')),
    row(needs.coinsMissing === 0,
      needs.coinsMissing === 0 ? 'เหรียญพอแล้ว' : `ขาดอีก ${needs.coinsMissing} เหรียญ`,
      needs.coinsMissing > 0 && progressBar(ctx.state.balance, plan.price, 'เหรียญที่มี')),
  ]
  if (plan.targetLevel === 3) {
    const status = quizStatus(ctx.state, buildingId)
    const total = quizQuestions(buildingId).length
    const pass = quizPassScore(total, tierOf(ctx.state, buildingId))
    rows.push(row(status === 'passed',
      status === 'passed' ? 'ผ่านแบบฝึกแล้ว'
        : status === 'available' ? `ผ่านแบบฝึก ${pass} จาก ${total} ข้อ`
        : 'แบบฝึกเปิดให้ลองใหม่วันจันทร์ที่จะถึง ไม่เสียเหรียญ',
      status === 'available' && h('button', {
        class: 'btn', type: 'button', onclick: () => { closeSheet(); openQuizSheet(ctx, buildingId) },
      }, 'ทำแบบฝึก')))
  }
  if (needs.waitForNextWeek) rows.push(row(false, 'อัปเกรดได้สัปดาห์ละ 2 ครั้ง หลังละครั้ง ทำต่อได้วันจันทร์ที่จะถึง'))
  return rows
}

/** First visit: pick the remaining free buildings. Can be closed and done later from the town screen. */
export function openWelcomeSheet(ctx: AppContext): void {
  const sheet = openSheet('เกาะใหญ่ขึ้นแล้ว!')
  const chosen = new Set<string>()
  const { freeLeft } = buildQuote(ctx.state, '')!
  const save = h('button', { class: 'btn primary wide', type: 'button', disabled: true }, `เลือกได้ ${freeLeft} หลัง`)
  const inputs: HTMLInputElement[] = []
  const boxes = BUILDINGS.filter(b => !buildingRow(ctx.state, b.id)).map(b => {
    const input = h('input', { class: 'sr-only', type: 'checkbox', value: b.id })
    inputs.push(input)
    input.addEventListener('change', () => {
      if (input.checked) chosen.add(b.id)
      else chosen.delete(b.id)
      for (const other of inputs) other.disabled = !other.checked && chosen.size >= freeLeft
      save.disabled = chosen.size === 0
      save.textContent = chosen.size === 0 ? `เลือกได้ ${freeLeft} หลัง` : `สร้าง ${chosen.size} หลังนี้`
    })
    return h('label', { class: 'choice pick' }, input, h('span', {}, `${b.icon} ${b.name}`, h('small', {}, b.about)))
  })
  save.addEventListener('click', async () => {
    save.disabled = true
    const ok = await ctx.act(async () => {
      for (const id of chosen) await ctx.game.build(id, new Date())
    })
    sheet.close()
    if (!ok) return
    ctx.go('island')
    openTierSheet(ctx)
  })
  sheet.body.append(h('div', { class: 'form' },
    h('p', {}, `ห้องสมุดของคุณอยู่ครบเหมือนเดิม เลือกสร้างอาคารใหม่ฟรีได้อีก ${freeLeft} หลัง ที่เหลือใช้เหรียญสร้างทีหลังได้`),
    h('div', { class: 'pick-grid' }, ...boxes), save))
}
