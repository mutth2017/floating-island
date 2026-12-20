import {
  animalDef, buildingDef, buildingEggProgress, buildingRow, companionId, goldenEggProgress, nextEggOdds, unopenedEggs, type HatchedEgg,
} from '../../app/game'
import { ANIMALS, type AnimalDef } from '../../data/animals'
import { BUILDINGS } from '../../data/buildings'
import { companionBonus, RANKS, type EggProgress, type Rank } from '../../engine/eggs'
import { animalPicture } from '../../scene/animalPictures'
import type { EggRow } from '../../storage/db'
import type { AppContext } from '../context'
import { h, openSheet, progressBar, toast } from '../dom'
import { errorText } from '../messages'

const SHAKE_MS = 1300
const CRACK_MS = 450
const MAX_HEARTS = 5

const bonusText = (rank: Rank) => `+${Math.round((companionBonus(rank) - 1) * 100)}% เหรียญ`
const eggName = (egg: EggRow) => (egg.type === 'golden' ? 'ไข่ทอง' : `ไข่${buildingDef(egg.source_building!).name}`)

const rankBadge = (rank: Rank) => h('span', { class: `rank rank-${rank}` }, rank)

const eggShape = (egg: EggRow, size = '') =>
  h('span', { class: `egg ${egg.type} ${size}`, 'aria-hidden': 'true' },
    egg.source_building && h('span', { class: 'egg-mark' }, buildingDef(egg.source_building).icon))

function picture(animal: AnimalDef, className = ''): HTMLElement {
  const src = animalPicture(animal.id, true)
  return src
    ? h('img', { class: `animal-pic ${className}`, src, alt: '' })
    : h('span', { class: `animal-pic ${className}`, 'aria-hidden': 'true' }, '🐾')
}

export function renderEggs(ctx: AppContext): HTMLElement {
  const eggs = unopenedEggs(ctx.state)
  return h('div', { class: 'screen-inner' },
    h('h1', {}, 'ไข่และสัตว์'),
    h('section', { class: 'hatchery' },
      h('h2', {}, eggs.length === 0 ? 'ยังไม่มีไข่' : `พร้อมฟัก ${eggs.length} ใบ`),
      eggs.length === 0
        ? h('p', {}, 'ทำเควสต์ในอาคารเดิมครบ 10 วัน ได้ไข่ 1 ใบครับ')
        : h('div', { class: eggs.length === 1 ? 'egg-row single' : 'egg-row' }, ...eggs.map(egg => h('button', {
            class: 'egg-btn', type: 'button', 'aria-label': `ฟัก${eggName(egg)}`, onclick: () => openHatchSheet(ctx, egg),
          }, eggShape(egg, eggs.length === 1 ? 'big' : ''), eggName(egg), h('span', { class: 'btn primary' }, 'ฟักไข่'))))),
    h('section', { class: 'card egg-progress' },
      h('h2', {}, 'ไข่ใบถัดไป'),
      progressRow('🥚 ไข่ทอง', goldenEggProgress(ctx.state), 'เป้าสัปดาห์'),
      ...BUILDINGS.flatMap(({ id, icon, name }) => {
        const row = buildingRow(ctx.state, id)
        return row ? [progressRow(`${icon} ${name}`, buildingEggProgress(row), 'วัน')] : []
      })),
    oddsSection(ctx),
    collectionSection(ctx))
}

function progressRow(label: string, p: EggProgress, unit: string): HTMLElement {
  return h('div', {},
    h('div', { class: 'row' }, h('span', {}, label), h('strong', {}, `${p.current}/${p.needed} ${unit}`)),
    progressBar(p.current, p.needed, label))
}

const percent = (value: number) => `${value.toLocaleString('th-TH', { maximumFractionDigits: 1 })}%`

function oddsSection(ctx: AppContext): HTMLElement {
  const building = nextEggOdds(ctx.state, 'building')
  const golden = nextEggOdds(ctx.state, 'golden')
  const { eggsUntilSure } = building
  return h('section', { class: 'card' },
    h('h2', {}, 'โอกาสของไข่ใบถัดไป'),
    h('table', { class: 'odds' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'แรงค์'), h('th', { scope: 'col' }, 'ไข่อาคาร'), h('th', { scope: 'col' }, 'ไข่ทอง'))),
      h('tbody', {}, ...RANKS.map(r => h('tr', {},
        h('th', { scope: 'row' }, rankBadge(r)), h('td', {}, percent(building.odds[r])), h('td', {}, percent(golden.odds[r])))))),
    h('p', { class: 'note' }, eggsUntilSure === 1
      ? 'ใบถัดไปได้แรงค์ B ขึ้นไปแน่นอน'
      : `ได้แรงค์ B ขึ้นไปแน่นอนภายใน ${eggsUntilSure} ใบ นับรวมไข่ทุกชนิด`),
    h('p', { class: 'hint' }, 'ไข่ได้จากการทำเควสต์จริงเท่านั้น ซื้อไม่ได้'))
}

function collectionSection(ctx: AppContext): HTMLElement {
  const owned = ctx.state.phase2!.animals
  const companion = companionId(ctx.state)
  return h('section', { class: 'album' },
    h('h2', {}, `สมุดสะสม ${owned.length}/${ANIMALS.length}`),
    h('div', { class: 'animal-grid' }, ...ANIMALS.map(animal => {
      const mine = owned.find(a => a.animal_id === animal.id)
      if (!mine) {
        return h('div', { class: 'animal-card missing', role: 'img', 'aria-label': `แรงค์ ${animal.rank} ยังไม่เจอ` },
          rankBadge(animal.rank), picture(animal, 'shadow'), h('strong', {}, '???'))
      }
      return h('button', {
        class: `animal-card card-${animal.rank}${animal.id === companion ? ' walking' : ''}`, type: 'button',
        onclick: () => openAnimalSheet(ctx, animal),
      }, rankBadge(animal.rank), picture(animal), h('strong', {}, animal.name), hearts(mine.affection),
        animal.id === companion && h('small', {}, 'กำลังพาเดิน'))
    })))
}

function hearts(affection: number): HTMLElement {
  const text = affection === 0 ? '♡' : affection <= MAX_HEARTS ? '♥'.repeat(affection) : `♥ ×${affection}`
  return h('span', { class: 'hearts', role: 'img', 'aria-label': `ความสนิท ${affection}` }, text)
}

function openAnimalSheet(ctx: AppContext, animal: AnimalDef): void {
  const sheet = openSheet(animal.name)
  const mine = ctx.state.phase2!.animals.find(a => a.animal_id === animal.id)!
  const isCompanion = companionId(ctx.state) === animal.id
  sheet.body.append(h('div', { class: 'form hatch-result' },
    h('div', { class: `hatch-stage rank-glow-${animal.rank}` }, picture(animal, 'big')),
    h('p', {}, rankBadge(animal.rank), ` พาเดินแล้วได้ ${bonusText(animal.rank)}`),
    h('p', {}, 'ความสนิท ', hearts(mine.affection)),
    h('p', { class: 'hint' }, 'ได้ตัวซ้ำเมื่อไหร่ ความสนิทเพิ่มขึ้น 1 หัวใจ'),
    h('button', {
      class: 'btn primary wide', type: 'button', disabled: isCompanion,
      onclick: () => chooseCompanion(ctx, animal, () => sheet.close()),
    }, isCompanion ? 'กำลังพาเดินอยู่' : 'พาเดิน')))
}

async function chooseCompanion(ctx: AppContext, animal: AnimalDef, done: () => void): Promise<void> {
  if (!await ctx.act(() => ctx.game.setCompanion(animal.id, new Date()))) return
  done()
  toast(`${animal.name}พาเดินแล้ว ${bonusText(animal.rank)}`)
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function openHatchSheet(ctx: AppContext, egg: EggRow): void {
  const sheet = openSheet(eggName(egg))
  const shape = eggShape(egg, 'big')
  const stage = h('div', { class: 'hatch-stage' }, shape)
  const button = h('button', { class: 'btn primary wide', type: 'button' }, 'แตะเพื่อฟัก')
  const body = h('div', { class: 'form hatch-result', 'aria-live': 'polite' }, stage, button)
  sheet.body.append(body)

  const hatch = async () => {
    button.disabled = true
    stage.onclick = null
    let result: HatchedEgg
    try {
      // Saved first: closing the game during the animation loses nothing.
      result = await ctx.game.openEgg(egg.id, Math.random, new Date())
    } catch (e) {
      toast(errorText(e))
      sheet.close()
      void ctx.refresh()
      return
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shape.classList.add('shake')
      await wait(SHAKE_MS)
      stage.classList.add(`rank-glow-${result.animal.rank}`)
      shape.classList.add('crack')
      await wait(CRACK_MS)
    }
    await ctx.refresh()
    showResult(result)
  }

  const showResult = ({ animal, isNew, affection }: HatchedEgg) => {
    stage.className = `hatch-stage open rank-glow-${animal.rank}`
    stage.replaceChildren(picture(animal, 'big'))
    const next = unopenedEggs(ctx.state)[0]
    const isCompanion = companionId(ctx.state) === animal.id
    button.remove()
    body.append(
      h('p', { class: 'praise' }, rankBadge(animal.rank), ` ${animalDef(animal.id).name}`),
      h('p', {}, isNew ? 'เพื่อนใหม่มาอยู่บนเกาะแล้ว!' : `สนิทกันมากขึ้นอีก 1 หัวใจ (${affection})`),
      ...[
        !isCompanion && h('button', {
          class: 'btn wide', type: 'button', onclick: () => chooseCompanion(ctx, animal, () => sheet.close()),
        }, `พาเดินเลย ${bonusText(animal.rank)}`),
        next && h('button', {
          class: 'btn wide', type: 'button', onclick: () => { sheet.close(); openHatchSheet(ctx, next) },
        }, 'ฟักใบต่อไป'),
        h('button', { class: 'btn primary wide', type: 'button', onclick: () => sheet.close() }, 'ยินดีที่ได้รู้จัก'),
      ].filter(x => x instanceof HTMLElement))
  }
  button.addEventListener('click', () => void hatch())
  stage.onclick = () => { if (!button.disabled) void hatch() }
}
