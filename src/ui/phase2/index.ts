import './phase2.css'
import { buildingRow } from '../../app/game'
import { TownScene } from '../../scene/TownScene'
import { h } from '../dom'
import { openSettingsSheet } from '../settingsSheet'
import { renderWeek } from '../weekScreen'
import type { Phase2Ui } from '../context'
import { renderEggs } from './eggScreen'
import { renderTownQuests, selectBuilding } from './questsScreen'
import { openTierSheet } from './tierSheet'
import { openBuildingSheet, openWelcomeSheet, renderTown } from './townScreen'

export const phase2Ui: Phase2Ui = {
  tabs: [
    { id: 'island', label: 'เกาะ', icon: '🏝️' },
    { id: 'quests', label: 'เควสต์', icon: '📖' },
    { id: 'shop', label: 'เมือง', icon: '🏘️' },
    { id: 'eggs', label: 'ไข่', icon: '🥚' },
    { id: 'week', label: 'สัปดาห์', icon: '🗓️' },
  ],
  screens: { quests: renderTownQuests, shop: renderTown, eggs: renderEggs, week: renderWeek },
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
