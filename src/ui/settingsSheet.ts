import { ECONOMY } from '../config/economy'
import { daysBetween } from '../engine/time'
import type { Difficulty } from '../engine/types'
import type { ImportLosses } from '../storage/exportImport'
import { exportData, isStorageSafe } from './backup'
import type { AppContext } from './context'
import { h, openSheet, toast } from './dom'

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'hard', label: 'ยาก' },
  { id: 'medium', label: 'กลาง' },
  { id: 'easy', label: 'ง่าย' },
]

/** `difficulty` replaces the library difficulty choice (phase 2 sets a tier for every building). */
export function openSettingsSheet(ctx: AppContext, difficulty?: (closeSheet: () => void) => HTMLElement): void {
  const sheet = openSheet('ตั้งค่า')
  const { settings } = ctx.state

  const radios = <T extends string | number>(
    name: string, legend: string, options: { id: T; label: string; detail?: string }[],
    current: T, save: (value: T) => Promise<boolean>,
  ) => h('fieldset', { class: 'choices' },
    h('legend', { class: 'label' }, legend),
    h('div', { class: 'choice-row' }, ...options.map(o => h('label', { class: 'choice' },
      h('input', {
        class: 'sr-only', type: 'radio', name, value: String(o.id), checked: o.id === current,
        onchange: () => save(o.id),
      }),
      h('span', {}, o.label, o.detail && h('small', {}, o.detail))))))

  const days = Array.from(
    { length: ECONOMY.weeklyGoalMax - ECONOMY.weeklyGoalMin + 1 }, (_, i) => ECONOMY.weeklyGoalMin + i)

  const importInput = h('input', {
    class: 'sr-only', type: 'file', accept: 'application/json,.json',
    onchange: async (event: Event) => {
      const input = event.target as HTMLInputElement
      const file = input.files?.[0]
      if (!file) return
      const json = await file.text()
      input.value = ''
      await confirmImport(ctx, json, file.name, () => sheet.close())
    },
  })

  sheet.body.append(h('div', { class: 'form settings' },
    ...(difficulty ? [difficulty(() => sheet.close())] : [radios('difficulty', 'การอ่านหนังสือยากแค่ไหนสำหรับคุณ', DIFFICULTIES.map(d => {
      const { lv2, lv3 } = ECONOMY.libraryUpgrade[d.id]
      return { ...d, detail: `${lv2.price}/${lv3.price} เหรียญ ${lv2.questDays}/${lv3.questDays} วัน` }
    }), settings.libraryDifficulty,
    value => ctx.act(() => ctx.game.updateSettings({ libraryDifficulty: value }, new Date()))),
    h('p', { class: 'hint' }, 'ยิ่งยาก ยิ่งอัปเกรดถูกลง ตัวเลขคือราคาและวันที่อ่านของเลเวล 2/3')]),

    radios('goal', 'เป้าสัปดาห์ (วันที่ทำเควสต์)', days.map(n => ({ id: n, label: String(n) })), settings.weeklyGoal,
      value => ctx.act(async () => {
        const reached = await ctx.game.updateSettings({ weeklyGoal: value }, new Date())
        if (reached) toast('ถึงเป้าสัปดาห์แล้ว! มีกล่องรออยู่ในหน้าสัปดาห์')
      })),

    h('p', { class: 'label' }, 'สำรองข้อมูล'),
    h('p', { class: 'hint' }, 'ข้อมูลอยู่ในเครื่องนี้เท่านั้น ส่งออกเก็บไว้สัปดาห์ละครั้งจะอุ่นใจกว่า'),
    h('p', { class: 'hint' }, settings.lastBackupDay === undefined ? 'ยังไม่เคยสำรองข้อมูล'
      : settings.lastBackupDay === ctx.state.gameDay ? 'สำรองล่าสุดวันนี้'
      : `สำรองล่าสุดเมื่อ ${daysBetween(settings.lastBackupDay, ctx.state.gameDay)} วันก่อน`),
    !isStorageSafe() && h('p', { class: 'note' }, 'เครื่องนี้อาจล้างข้อมูลเกมเองได้ถ้าพื้นที่ใกล้เต็ม สำรองบ่อยขึ้นหน่อยนะครับ'),
    h('button', { class: 'btn', type: 'button', onclick: () => exportData(ctx) }, 'ส่งออกข้อมูล (JSON)'),
    h('label', { class: 'btn quiet import-btn' }, 'นำเข้าข้อมูล (JSON)', importInput),
  ))
}

/** In the order the player would miss them */
const LOSS_TEXT: [keyof ImportLosses, string, string][] = [
  ['quests', 'เควสต์ที่ทำแล้ว', 'อัน'], ['buildings', 'อาคาร', 'หลัง'], ['animals', 'สัตว์', 'ตัว'],
  ['eggs', 'ไข่ที่ยังไม่ฟัก', 'ใบ'], ['drugCards', 'การ์ดยา', 'ใบ'], ['books', 'หนังสือ', 'เล่ม'],
]
const BAD_FILE = 'ไฟล์นี้ใช้ไม่ได้ ข้อมูลเดิมยังอยู่ครบ ลองเลือกไฟล์ที่ส่งออกจากเกมนี้นะครับ'

async function confirmImport(ctx: AppContext, json: string, fileName: string, onDone: () => void): Promise<void> {
  let losses: ImportLosses
  try {
    losses = await ctx.game.importLosses(json)
  } catch (e) {
    console.error(e)
    toast(BAD_FILE)
    return
  }
  const lost = LOSS_TEXT.filter(([key]) => losses[key] > 0)
  const sheet = openSheet('นำเข้าข้อมูลนี้ไหม')
  const error = h('p', { class: 'form-error', role: 'alert' })
  const confirm = async () => {
    try {
      await ctx.game.importJson(json)
    } catch (e) {
      console.error(e)
      error.textContent = BAD_FILE
      return
    }
    sheet.close()
    onDone()
    await ctx.refresh()
    toast('นำเข้าข้อมูลแล้วครับ')
  }
  sheet.body.append(h('div', { class: 'form' },
    h('p', {}, `ข้อมูลในเครื่องตอนนี้จะถูกแทนที่ด้วยไฟล์ ${fileName} ทั้งหมด และย้อนกลับไม่ได้`),
    lost.length > 0 && h('div', { class: 'note', role: 'alert' },
      h('strong', {}, 'ของในเครื่องที่ไม่มีในไฟล์นี้จะหายไป'),
      h('ul', { class: 'losses' }, ...lost.map(([key, name, unit]) => h('li', {}, `${name} ${losses[key]} ${unit}`)))),
    h('button', { class: 'btn wide', type: 'button', onclick: () => exportData(ctx) }, 'สำรองข้อมูลตอนนี้ก่อน'),
    error,
    h('button', { class: 'btn primary wide', type: 'button', onclick: confirm }, 'แทนที่ข้อมูล'),
    h('button', { class: 'btn quiet', type: 'button', onclick: () => sheet.close() }, 'ยกเลิก')))
}
