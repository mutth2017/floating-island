import { tierOf } from '../../app/game'
import { ECONOMY, ECONOMY_PHASE2 } from '../../config/economy'
import { BUILDINGS, BUILDING_IDS } from '../../data/buildings'
import { areTiersValid, countTiers, type Tiers } from '../../engine/tiers'
import type { Difficulty } from '../../engine/types'
import type { AppContext } from '../context'
import { h, openSheet, toast } from '../dom'

export const TIER_NAMES: Record<Difficulty, string> = { hard: 'ยาก', medium: 'กลาง', easy: 'ง่าย' }
const ORDER = ['hard', 'medium', 'easy'] as const

export function openTierSheet(ctx: AppContext): void {
  const sheet = openSheet('จัดระดับอาคาร')
  const tiers: Tiers = Object.fromEntries(BUILDING_IDS.map(id => [id, tierOf(ctx.state, id)]))
  const counts = h('p', { class: 'tier-counts', role: 'status' })
  const save = h('button', { class: 'btn primary wide', type: 'button' }, 'บันทึก')

  const update = () => {
    const count = countTiers(tiers)
    counts.replaceChildren(...ORDER.map(t => {
      const quota = ECONOMY_PHASE2.tierQuota[t]
      return h('span', { class: count[t] === quota ? 'chip ok' : 'chip' }, `${TIER_NAMES[t]} ${count[t]}/${quota}`)
    }))
    save.disabled = !areTiersValid(tiers, BUILDING_IDS)
  }
  save.addEventListener('click', async () => {
    if (!await ctx.act(() => ctx.game.setTiers(tiers, new Date()))) return
    sheet.close()
    toast('จัดระดับอาคารแล้วครับ')
  })

  sheet.body.append(h('div', { class: 'form' },
    h('p', {}, 'เรื่องไหนยากสำหรับคุณ ให้เลือก “ยาก” หลังนั้นจะอัปเกรดถูกลงและใช้วันน้อยลง'),
    ...BUILDINGS.map(b => h('fieldset', { class: 'choices tier-row' },
      h('legend', { class: 'sr-only' }, b.name),
      h('span', { 'aria-hidden': 'true' }, `${b.icon} ${b.name}`),
      h('div', { class: 'choice-row' }, ...ORDER.map(t => h('label', { class: 'choice' },
        h('input', {
          class: 'sr-only', type: 'radio', name: `tier-${b.id}`, value: t, checked: tiers[b.id] === t,
          onchange: () => { tiers[b.id] = t; update() },
        }),
        h('span', {}, TIER_NAMES[t])))))),
    h('p', { class: 'hint' }, ORDER.map(t => {
      const { lv2, lv3 } = ECONOMY.libraryUpgrade[t]
      return `${TIER_NAMES[t]}: ${lv2.price}/${lv3.price} เหรียญ ${lv2.questDays}/${lv3.questDays} วัน`
    }).join(' · ')),
    h('div', { class: 'sticky-foot' }, counts, save)))
  update()
}
