import { backupOverdueDays } from '../engine/backup'
import { downloadJSON } from '../storage/exportImport'
import type { AppContext } from './context'
import { toast } from './dom'
import { errorText } from './messages'

let storageIsSafe = true
/** Whether the phone promised not to clear the game's data. */
export const setStorageSafe = (safe: boolean): void => { storageIsSafe = safe }
export const isStorageSafe = (): boolean => storageIsSafe

/** Days since the last backup when the player should make one now, or null. */
export function backupOverdue(ctx: AppContext): number | null {
  const { state } = ctx
  if (state.quests.length === 0) return null
  return backupOverdueDays({
    gameDay: state.gameDay,
    firstDay: state.wallet.find(t => t.reason === 'initial')?.game_day ?? state.gameDay,
    lastBackupDay: state.settings.lastBackupDay,
    storageIsSafe,
  })
}

export async function exportData(ctx: AppContext): Promise<void> {
  const name = `floating-island-${ctx.state.gameDay}.json`
  try {
    const json = await ctx.game.exportJson()
    if (!await saveFile(json, name)) return
    await ctx.game.markBackup(new Date())
    await ctx.refresh()
    toast('ส่งออกข้อมูลแล้วครับ')
  } catch (e) {
    toast(errorText(e))
  }
}

/** False when the player closed the share sheet without saving. */
async function saveFile(json: string, name: string): Promise<boolean> {
  const file = new File([json], name, { type: 'application/json' })
  // An installed iOS app saves files most reliably through the share sheet ("Save to Files").
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
    }
  }
  downloadJSON(json, name)
  return true
}
