import './phase2.css'
import './theme.css'
import { buildingRow } from '../../app/game'
import { TownScene } from '../../scene/TownScene'
import { h } from '../dom'
import { openSettingsSheet } from '../settingsSheet'
import type { Phase2Ui } from '../context'
import { renderEggs } from './eggScreen'
import { renderCheer, renderHome } from './homePanel'
import { icon } from './icons'
import { renderTownQuests, selectBuilding } from './questsScreen'
import { openTierSheet } from './tierSheet'
import { openBuildingSheet, openWelcomeSheet, renderTown } from './townScreen'
import { renderTownWeek } from './weekScreen'

// On the body, because sheets open outside the app element
document.body.classList.add('p2')

export const phase2Ui: Phase2Ui = {
  tabs: [
    { id: 'island', label: 'เกาะ', icon: icon('island') },
    { id: 'quests', label: 'เควสต์', icon: icon('quests') },
    { id: 'shop', label: 'เมือง', icon: icon('town') },
    { id: 'eggs', label: 'ไข่', icon: icon('egg') },
    { id: 'week', label: 'สัปดาห์', icon: icon('week') },
  ],
  screens: { quests: renderTownQuests, shop: renderTown, eggs: renderEggs, week: renderTownWeek },
  titles: { island: 'เกาะลอยฟ้า', quests: 'เควสต์', shop: 'เมือง', eggs: 'ไข่และสัตว์', week: 'สัปดาห์' },
  gearIcon: icon('gear'),
  coins: balance => [icon('coin'), h('span', { class: 'sr-only' }, 'เหรียญ '), h('span', {}, balance)],
  renderHome,
  renderCheer,
  openSettings: ctx => openSettingsSheet(ctx, closeSheet => h('div', { class: 'form' },
    h('p', { class: 'label' }, 'ระดับความยากของแต่ละอาคาร'),
    h('button', { class: 'btn', type: 'button', onclick: () => { closeSheet(); openTierSheet(ctx) } }, 'จัดระดับอาคาร'))),
  createScene: canvas => new TownScene(canvas),
  onBuildingTap(ctx, buildingId) {
    if (!buildingRow(ctx.state, buildingId)) return openBuildingSheet(ctx, buildingId)
    selectBuilding(buildingId)
    ctx.go('quests')
  },
  start(ctx) {
    if (import.meta.env.DEV && location.hash === '#debug') {
      void import('./debugPanel').then(m => m.openDebugPanel(ctx))
      return
    }
    if (ctx.state.phase2!.buildings.length === 1) openWelcomeSheet(ctx)
  },
}
