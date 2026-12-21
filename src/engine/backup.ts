import { daysBetween } from './time'

/** Days without a backup before the game says so. Shorter when the phone may clear the data by itself. */
export const BACKUP_REMIND_DAYS = 14
export const BACKUP_REMIND_DAYS_UNSAFE = 7

/** Days since the last backup when it is time to make one, or null. Counts from the first day if there is none. */
export function backupOverdueDays(input: {
  gameDay: string
  firstDay: string
  lastBackupDay: string | undefined
  storageIsSafe: boolean
}): number | null {
  const days = daysBetween(input.lastBackupDay ?? input.firstDay, input.gameDay)
  return days >= (input.storageIsSafe ? BACKUP_REMIND_DAYS : BACKUP_REMIND_DAYS_UNSAFE) ? days : null
}
