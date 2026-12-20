import type { Game, GameState } from '../app/game'
import type { GameScene } from '../scene/SceneBase'

export type Tab = 'island' | 'quests' | 'shop' | 'eggs' | 'week'

export interface TabDef { id: Tab; label: string; icon: string | Node }

export type Screens = Partial<Record<Tab, (ctx: AppContext) => HTMLElement>>

/** Phase 2 UI. Loaded only when its switch is on, so phase 1 runs its own screens unchanged. */
export interface Phase2Ui {
  tabs: TabDef[]
  screens: Screens
  openSettings(ctx: AppContext): void
  gearIcon: Node
  /** Name of each tab, shown in the top bar */
  titles: Partial<Record<Tab, string>>
  coins(balance: string): Node[]
  /** Panel below the island, in place of the speech bubble */
  renderHome(ctx: AppContext): HTMLElement
  renderCheer(ctx: AppContext): HTMLElement
  createScene(canvas: HTMLCanvasElement): GameScene
  onBuildingTap(ctx: AppContext, buildingId: string): void
  /** Runs once after the first draw */
  start(ctx: AppContext): void
}

export interface AppContext {
  game: Game
  scene: GameScene | null
  state: GameState
  /** Reloads state from storage and redraws the current screen. */
  refresh(): Promise<void>
  go(tab: Tab): void
  /** Runs an action, then refreshes. Shows a Thai message if it fails. Returns whether it worked. */
  act(action: () => Promise<unknown>): Promise<boolean>
  /** Phase 2: picture on the sheet of a finished quest */
  cheer?(): HTMLElement
}
