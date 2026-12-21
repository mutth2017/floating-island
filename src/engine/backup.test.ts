import { describe, expect, it } from 'vitest'
import { backupOverdueDays } from './backup'

const base = { firstDay: '2026-12-20', lastBackupDay: undefined, storageIsSafe: true }

describe('backup reminder', () => {
  it('waits 14 days from the first day, then from the last backup', () => {
    expect(backupOverdueDays({ ...base, gameDay: '2027-01-02' })).toBeNull()
    expect(backupOverdueDays({ ...base, gameDay: '2027-01-03' })).toBe(14)
    expect(backupOverdueDays({ ...base, gameDay: '2027-01-03', lastBackupDay: '2027-01-01' })).toBeNull()
    expect(backupOverdueDays({ ...base, gameDay: '2027-01-16', lastBackupDay: '2027-01-01' })).toBe(15)
  })

  it('comes after 7 days when the phone may clear the data', () => {
    expect(backupOverdueDays({ ...base, gameDay: '2026-12-26', storageIsSafe: false })).toBeNull()
    expect(backupOverdueDays({ ...base, gameDay: '2026-12-27', storageIsSafe: false })).toBe(7)
  })
})
