import { buildingLevels, islandAnimals, type Game, unopenedEggs } from '../app/game'
import { IslandScene } from '../scene/IslandScene'
import { getGreeting } from '../scene/greetings'
import type { GameScene } from '../scene/SceneBase'
import type { AppContext, Phase2Ui, Screens, Tab, TabDef } from './context'
import { h, toast } from './dom'
import { errorText } from './messages'
import { renderQuests } from './questScreen'
import { openSettingsSheet } from './settingsSheet'
import { renderShop } from './shopScreen'
import { renderWeek } from './weekScreen'

const TABS: TabDef[] = [
  { id: 'island', label: 'เกาะ', icon: '🏝️' },
  { id: 'quests', label: 'เควสต์', icon: '📖' },
  { id: 'shop', label: 'ร้าน', icon: '🛍️' },
  { id: 'week', label: 'สัปดาห์', icon: '🗓️' },
]

const SCREENS: Screens = {
  quests: renderQuests,
  shop: renderShop,
  week: renderWeek,
}

export async function startApp(root: HTMLElement, game: Game, phase2: Phase2Ui | null = null): Promise<void> {
  const tabs = phase2?.tabs ?? TABS
  const screens = phase2?.screens ?? SCREENS
  const openSettings = phase2?.openSettings ?? openSettingsSheet
  const initialState = await game.load(new Date())

  const canvas = h('canvas', { id: 'island-canvas', role: 'img', 'aria-label': 'เกาะลอยฟ้าของคุณ' })
  const coins = h('div', { class: 'coins' })
  const settingsButton = h('button', {
    class: 'icon-btn', type: 'button', 'aria-label': 'ตั้งค่า', onclick: () => openSettings(ctx),
  }, phase2?.gearIcon ?? '⚙️')
  const title = phase2 && h('div', { class: 'sign', 'aria-hidden': 'true' })
  const home = phase2 && h('div', { class: 'home' })
  const bubble = h('div', { class: 'cat-bubble' })
  const screen = h('main', { class: 'screen', hidden: true })
  const nav = h('nav', { class: 'tabs', 'aria-label': 'เมนูหลัก', style: phase2 && `grid-template-columns: repeat(${tabs.length}, 1fr)` }, ...tabs.map(t =>
    h('button', { type: 'button', 'data-tab': t.id, onclick: () => ctx.go(t.id) },
      h('span', { class: 'tab-icon', 'aria-hidden': 'true' }, t.icon), t.label)))
  root.append(canvas, h('header', { class: 'top' }, coins, title, settingsButton), bubble, ...(home ? [home] : []), screen, nav)

  let scene: GameScene | null = null
  try {
    scene = phase2 ? phase2.createScene(canvas) : new IslandScene(canvas)
  } catch (e) {
    // The quest loop must keep working even if WebGL is unavailable.
    console.error(e)
    toast('แสดงเกาะ 3D ไม่ได้ในเครื่องนี้ แต่เควสต์ยังใช้ได้ปกติครับ')
  }

  let tab: Tab = 'island'

  const draw = () => {
    const { state } = ctx
    const balance = state.balance.toLocaleString('th-TH')
    if (phase2) {
      root.dataset.tab = tab
      coins.replaceChildren(...phase2.coins(balance))
      title!.textContent = phase2.titles[tab] ?? ''
      home!.hidden = tab !== 'island'
      if (tab === 'island') home!.replaceChildren(phase2.renderHome(ctx))
    } else {
      coins.textContent = `🪙 ${balance}`
    }
    bubble.textContent = getGreeting(new Date(), state.quests.filter(q => q.game_day === state.gameDay).map(q => q.area), false)
    bubble.hidden = tab !== 'island' || phase2 !== null
    screen.hidden = tab === 'island'
    for (const button of nav.querySelectorAll('button')) {
      if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
      button.classList.toggle('has-gift', (button.dataset.tab === 'week' && state.unopenedBoxes.length > 0) ||
        (button.dataset.tab === 'eggs' && unopenedEggs(state).length > 0))
    }
    scene?.setActive(tab === 'island')
    scene?.setBuildings(buildingLevels(state))
    scene?.setDecorations(state.ownedItemIds)
    scene?.setAnimals?.(islandAnimals(state))
    if (tab !== 'island') {
      const top = screen.scrollTop
      screen.replaceChildren(screens[tab]!(ctx))
      screen.scrollTop = top
    }
  }

  const ctx: AppContext = {
    game,
    scene,
    state: initialState,
    async refresh() {
      ctx.state = await game.load(new Date())
      draw()
    },
    go(next) {
      tab = next
      draw()
      screen.scrollTop = 0
      void ctx.refresh()
    },
    async act(action) {
      try {
        await action()
      } catch (e) {
        toast(errorText(e))
        return false
      }
      await ctx.refresh()
      return true
    },
    cheer: phase2 ? () => phase2.renderCheer(ctx) : undefined,
  }

  if (scene) scene.onBuildingTap = id => (phase2 ? phase2.onBuildingTap(ctx, id) : ctx.go('quests'))
  // Coming back to the app may mean a new game day.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void ctx.refresh()
  })
  draw()
  phase2?.start(ctx)
}
