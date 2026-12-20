import { SHOP_ITEMS } from '../data/shopItems'
import type { WeeklyBoxResult } from '../engine/weeklyGoal'
import type { AppContext } from './context'
import { h, openSheet, toast } from './dom'
import { errorText } from './messages'

const SHAKE_MS = 900

export function openBoxSheet(ctx: AppContext, boxId: string): void {
  const sheet = openSheet('กล่องรางวัลประจำสัปดาห์')
  const box = h('button', { class: 'gift', type: 'button', 'aria-label': 'เปิดกล่อง' },
    h('span', { class: 'gift-lid' }), h('span', { class: 'gift-base' }))
  const hint = h('p', { class: 'praise' }, 'แตะกล่องเพื่อเปิด')
  const area = h('div', { class: 'success' }, box, hint)

  box.addEventListener('click', async () => {
    box.disabled = true
    hint.textContent = 'กำลังเปิด...'
    box.classList.add('shaking')
    let result: WeeklyBoxResult
    try {
      ;[result] = await Promise.all([
        ctx.game.openBox(boxId, Math.random(), new Date()),
        new Promise(resolve => setTimeout(resolve, SHAKE_MS)),
      ])
    } catch (e) {
      sheet.close()
      toast(errorText(e))
      return
    }
    box.classList.replace('shaking', 'opened')
    await ctx.refresh()

    if (result.type === 'coins') {
      hint.textContent = `ของตกแต่งครบแล้ว ได้ ${result.coins} เหรียญแทน`
      area.append(h('button', { class: 'btn primary wide', type: 'button', onclick: () => sheet.close() }, 'ขอบคุณ'))
      return
    }
    const { decorationId } = result
    hint.textContent = `ได้${SHOP_ITEMS.find(i => i.id === decorationId)!.name}!`
    area.append(h('button', {
      class: 'btn primary wide', type: 'button',
      onclick: () => {
        sheet.close()
        ctx.go('island')
        ctx.scene?.showDecoration(decorationId)
      },
    }, 'ไปดูบนเกาะ'))
  })
  sheet.body.append(area)
}
