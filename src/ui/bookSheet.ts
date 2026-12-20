import type { BookRow } from '../storage/db'
import type { AppContext } from './context'
import { h, openSheet, toast } from './dom'
import { errorText } from './messages'
import { parsePage } from './parse'

export function openBookSheet(ctx: AppContext, book?: BookRow, buildingId?: string): void {
  const sheet = openSheet(book ? 'แก้ไขหนังสือ' : 'เพิ่มหนังสือ')
  const numeric = { type: 'text', inputmode: 'numeric', autocomplete: 'off' }
  const title = h('input', { id: 'book-title', type: 'text', maxlength: 120, autocomplete: 'off', value: book?.title })
  const pages = h('input', { id: 'book-pages', ...numeric, value: book && String(book.totalPages) })
  const last = h('input', { id: 'book-last', ...numeric, placeholder: '0' })
  const error = h('p', { class: 'form-error', role: 'alert' })
  const save = h('button', { class: 'btn primary wide', type: 'submit' }, 'บันทึก')

  const submit = async (event: Event) => {
    event.preventDefault()
    save.disabled = true
    try {
      await ctx.game.saveBook({
        id: book?.id,
        buildingId: book ? book.building_id : buildingId,
        title: title.value,
        totalPages: parsePage(pages.value),
        lastReadPage: book ? book.lastReadPage : last.value.trim() === '' ? 0 : parsePage(last.value),
      })
    } catch (e) {
      error.textContent = errorText(e)
      save.disabled = false
      return
    }
    sheet.close()
    toast(book ? 'แก้ไขแล้วครับ' : 'เพิ่มหนังสือแล้วครับ')
    await ctx.refresh()
  }

  sheet.body.append(h('form', { class: 'form', novalidate: true, onsubmit: submit },
    h('label', { for: 'book-title' }, 'ชื่อหนังสือ'), title,
    h('label', { for: 'book-pages' }, 'จำนวนหน้าทั้งหมด'), pages,
    !book && h('label', { for: 'book-last' }, 'อ่านถึงหน้าไหนแล้ว (ถ้าอ่านค้างอยู่)'), !book && last,
    error, save,
  ))
  if (!book) title.focus()
}
