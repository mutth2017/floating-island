import { BUILDINGS } from '../../data/buildings'
import { ANIMALS } from '../../data/animals'
import type { BuildingLevel } from '../../engine/types'
import type { AppContext } from '../context'
import { h } from '../dom'

/** The most animals that walk at the same time */
const FULL_ISLAND_ANIMALS = 6

/** Dev only, opened with #debug. Changes what is shown, never what is saved. */
export function openDebugPanel(ctx: AppContext): void {
  const { scene } = ctx
  if (!scene) return
  const show = scene.setBuildings.bind(scene)
  scene.setBuildings = () => {} // the saved town must not take over again
  const levels: Record<string, BuildingLevel> = {}
  const set = (ids: string[], level: number) => {
    for (const id of ids) {
      if (level === 0) delete levels[id]
      else levels[id] = level as BuildingLevel
    }
    show(levels)
  }
  const buttons = (ids: string[]) => [0, 1, 2, 3].map(level =>
    h('button', { class: 'btn', type: 'button', onclick: () => set(ids, level) }, String(level)))
  const showAnimals = scene.setAnimals?.bind(scene)
  scene.setAnimals = () => {}
  const speed = h('strong', {}, '…')
  document.querySelector('#app')!.append(h('details', { class: 'debug-panel' },
    h('summary', {}, speed),
    h('div', {}, 'ทุกหลัง', ...buttons(BUILDINGS.map(b => b.id))),
    ...BUILDINGS.map(b => h('div', {}, b.name, ...buttons([b.id])))))
  Object.assign(window, { townScene: scene, setTownLevels: set })
  set(BUILDINGS.map(b => b.id), 3)
  showAnimals?.(ANIMALS.slice(-FULL_ISLAND_ANIMALS).map(a => a.id))
  measureSpeed(text => { speed.textContent = text })
}

/** Frames per second and the slowest frame, once a second */
function measureSpeed(report: (text: string) => void): void {
  let start = performance.now()
  let last = start
  let frames = 0
  let slowest = 0
  const tick = (now: number) => {
    frames++
    slowest = Math.max(slowest, now - last)
    last = now
    if (now - start >= 1000) {
      report(`${Math.round((frames * 1000) / (now - start))} fps · ช้าสุด ${Math.round(slowest)} ms`)
      start = now
      frames = slowest = 0
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
