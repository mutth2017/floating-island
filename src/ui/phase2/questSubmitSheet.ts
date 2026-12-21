import { buildingDef, chineseWeek, questDef, type SubmitResult } from '../../app/game'
import { CHINESE_TOPICS, LANGUAGES } from '../../data/languageTopics'
import type { DailyPick, Language } from '../../storage/db'
import type { AppContext } from '../context'
import { h, openSheet } from '../dom'
import { clearDraft, draftPhotos, keepDraft } from '../drafts'
import { errorText } from '../messages'
import { showSuccess } from '../submitSheet'
import { createField, segmented, type FieldContext } from './evidenceFields'

/** Evidence form for every quest that is not about pages in a book. */
export function openQuestSubmitSheet(ctx: AppContext, pick: DailyPick): void {
  const { state } = ctx
  const def = questDef(pick.questId)
  const sheet = openSheet(def.title)
  const error = h('p', { class: 'form-error', role: 'alert' })
  const send = h('button', { class: 'btn primary wide', type: 'submit' }, 'ส่งหลักฐาน')
  const fieldContext: FieldContext = {
    state, quest: def, photos: draftPhotos(pick.id),
    setBusy: busy => { send.disabled = busy },
    setError: message => { error.textContent = message },
  }
  const fields = (def.fields ?? []).map(field => createField(field, fieldContext))

  let language: Language | undefined
  const languagePicker = buildingDef(def.area).uses === 'language' && !def.bonus && (() => {
    language = state.phase2!.languageTrack[0]?.language ?? 'en'
    const topic = chineseTopicNote(ctx)
    topic.hidden = language !== 'zh'
    return h('div', { class: 'form' },
      segmented('language', LANGUAGES, language, id => {
        language = id as Language
        topic.hidden = language !== 'zh'
      }), topic)
  })()

  const submit = async (event: Event) => {
    event.preventDefault()
    if (send.disabled) return
    send.disabled = true
    error.textContent = ''
    let result: SubmitResult
    try {
      result = await ctx.game.submitQuest({
        pickId: pick.id, questId: def.id, bookId: '', startPage: 0, endPage: 0, photo: null, summary: [],
        answers: fields.map(f => f.read()), language,
      }, new Date())
    } catch (e) {
      error.textContent = errorText(e)
      send.disabled = false
      return
    }
    clearDraft(pick.id)
    sheet.close()
    showSuccess(ctx, result)
    await ctx.refresh()
  }

  const form = h('form', { class: 'form', novalidate: true, onsubmit: submit },
    languagePicker, ...fields.map(f => f.element), error, send)
  keepDraft(form, pick.id, state.picks)
  sheet.body.append(form)
}

export function chineseTopicNote(ctx: AppContext): HTMLElement {
  const week = chineseWeek(ctx.state)
  const topic = CHINESE_TOPICS.filter(t => t.fromWeek <= week).at(-1)!
  return h('div', { class: 'note' },
    h('strong', {}, `จีนสัปดาห์ที่ ${week}: ${topic.title}`), h('p', {}, topic.tip))
}
