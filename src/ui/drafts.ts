import type { DailyPick } from '../storage/db'

/**
 * Half-filled evidence forms, kept until the quest is sent. Only a convenience on this device:
 * drafts are not player data, so they are not in the database or the backup file.
 */
const KEY = 'floating-island-drafts'
type Draft = Record<string, string | boolean>

const photos = new Map<string, Map<string, string>>()

function readAll(): Record<string, Draft> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Draft>
  } catch {
    return {}
  }
}

function writeAll(drafts: Record<string, Draft>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts))
  } catch { /* storage is full or off: the form still works, it is just not kept */ }
}

/** Photos of a draft by field label. Kept in memory only, they are too large for localStorage. */
export function draftPhotos(pickId: string): Map<string, string> {
  if (!photos.has(pickId)) photos.set(pickId, new Map())
  return photos.get(pickId)!
}

export function clearDraft(pickId: string): void {
  photos.delete(pickId)
  const { [pickId]: _sent, ...rest } = readAll()
  writeAll(rest)
}

type Control = HTMLInputElement | HTMLSelectElement
const isTick = (el: Control) => el.type === 'checkbox' || el.type === 'radio'

/** Puts the player's earlier answers back, then saves every change. Call when all fields are in the form. */
export function keepDraft(form: HTMLFormElement, pickId: string, picks: readonly DailyPick[]): void {
  const waiting = new Set(picks.filter(p => !p.doneQuestRowId).map(p => p.id))
  writeAll(Object.fromEntries(Object.entries(readAll()).filter(([id]) => waiting.has(id))))

  const controls = [...form.querySelectorAll<Control>('input, select')].filter(el => el.type !== 'file')
  // Only what the player changed is kept, so a page filled in by the game stays up to date.
  const draft: Draft = readAll()[pickId] ?? {}
  controls.forEach((el, i) => {
    const kept = draft[i]
    if (kept === undefined) return
    if (isTick(el)) (el as HTMLInputElement).checked = kept === true
    else if (el instanceof HTMLSelectElement && ![...el.options].some(o => o.value === kept)) return
    else el.value = String(kept)
    // The form's own listeners update hints and hidden parts.
    if (el.type !== 'radio' || kept === true) {
      el.dispatchEvent(new Event(isTick(el) || el instanceof HTMLSelectElement ? 'change' : 'input'))
    }
  })
  const save = (event: Event) => {
    const el = event.target as Control
    const i = controls.indexOf(el)
    if (i < 0) return
    if (el.type === 'radio') {
      controls.forEach((other, j) => { if (other.type === 'radio' && other.name === el.name) delete draft[j] })
    }
    draft[i] = isTick(el) ? (el as HTMLInputElement).checked : el.value
    writeAll({ ...readAll(), [pickId]: draft })
  }
  form.addEventListener('input', save)
  form.addEventListener('change', save)
}
