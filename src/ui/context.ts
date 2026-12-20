import type { Game, GameState } from '../app/game'
import type { IslandScene } from '../scene/IslandScene'

export type Tab = 'island' | 'quests' | 'shop' | 'week'

export interface AppContext {
  game: Game
  scene: IslandScene | null
  state: GameState
  /** Reloads state from storage and redraws the current screen. */
  refresh(): Promise<void>
  go(tab: Tab): void
  /** Runs an action, then refreshes. Shows a Thai message if it fails. Returns whether it worked. */
  act(action: () => Promise<unknown>): Promise<boolean>
}
