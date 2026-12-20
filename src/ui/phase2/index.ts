import './phase2.css'
import { h } from '../dom'
import { openSettingsSheet } from '../settingsSheet'
import { renderWeek } from '../weekScreen'
import type { Phase2Ui } from '../context'
import { renderTownQuests } from './questsScreen'
import { openTierSheet } from './tierSheet'
import { openWelcomeSheet, renderTown } from './townScreen'

export const phase2Ui: Phase2Ui = {
  tabs: [
    { id: 'island', label: 'เกาะ', icon: '🏝️' },
    { id: 'quests', label: 'เควสต์', icon: '📖' },
    { id: 'shop', label: 'เมือง', icon: '🏘️' },
    { id: 'week', label: 'สัปดาห์', icon: '🗓️' },
  ],
  screens: { quests: renderTownQuests, shop: renderTown, week: renderWeek },
  openSettings: ctx => openSettingsSheet(ctx, closeSheet => h('div', { class: 'form' },
    h('p', { class: 'label' }, 'ระดับความยากของแต่ละอาคาร'),
    h('button', { class: 'btn', type: 'button', onclick: () => { closeSheet(); openTierSheet(ctx) } }, 'จัดระดับอาคาร'))),
  start(ctx) {
    if (ctx.state.phase2!.buildings.length === 1) openWelcomeSheet(ctx)
  },
}
