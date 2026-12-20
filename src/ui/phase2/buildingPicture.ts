import { buildingDef, buildingLevels } from '../../app/game'
import { BUILDINGS } from '../../data/buildings'
import { buildingPictures } from '../../scene/modelPictures'
import type { AppContext } from '../context'
import { h } from '../dom'

/** The building as it stands on the island now, or its blueprint. Falls back to the emoji without WebGL. */
export function buildingPicture(ctx: AppContext, buildingId: string, className = ''): HTMLElement {
  const levels = buildingLevels(ctx.state)
  // All eight at once: they are drawn in one go and kept
  const src = buildingPictures(BUILDINGS.map(b => ({ id: b.id, level: levels[b.id] ?? 0 })))(buildingId)
  return src
    ? h('img', { class: `building-pic ${className}`, src, alt: '' })
    : h('span', { class: `building-pic ${className}`, 'aria-hidden': 'true' }, buildingDef(buildingId).icon)
}
