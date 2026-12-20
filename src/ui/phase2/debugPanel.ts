import { BUILDINGS } from '../../data/buildings'
import type { BuildingLevel } from '../../engine/types'
import type { AppContext } from '../context'
import { h } from '../dom'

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
  document.querySelector('#app')!.append(h('details', { class: 'debug-panel', open: true },
    h('summary', {}, 'debug: เลเวลอาคาร'),
    h('div', {}, 'ทุกหลัง', ...buttons(BUILDINGS.map(b => b.id))),
    ...BUILDINGS.map(b => h('div', {}, b.name, ...buttons([b.id])))))
  Object.assign(window, { townScene: scene, setTownLevels: set })
  set(BUILDINGS.map(b => b.id), 3)
}
