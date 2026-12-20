type Child = Node | string | null | undefined | false
type Props = Record<string, unknown>

/** Tiny element builder. Text is always set as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Props = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener)
    else if (key === 'class') el.className = String(value)
    else if (key === 'value' || key === 'disabled' || key === 'checked') Object.assign(el, { [key]: value })
    else el.setAttribute(key, value === true ? '' : String(value))
  }
  for (const child of children) if (child) el.append(child)
  return el
}

export function progressBar(value: number, max: number, label: string): HTMLElement {
  const fill = h('div', { class: 'bar-fill' })
  fill.style.width = `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`
  return h('div', {
    class: 'bar', role: 'progressbar', 'aria-label': label,
    'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': max,
  }, fill)
}

export interface Sheet {
  body: HTMLElement
  close(): void
}

/** Modal sheet. Closes by its button or Escape, never by a stray tap outside (typed text would be lost). */
export function openSheet(title: string): Sheet {
  const body = h('div', { class: 'sheet-body' })
  const dialog = h('dialog', { class: 'sheet', 'aria-label': title },
    h('header', { class: 'sheet-head' },
      h('h2', {}, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'ปิด', onclick: () => close() }, '✕'),
    ),
    body,
  )
  // Removed at once: the browser's own close event can arrive several frames late.
  const close = () => {
    dialog.close()
    dialog.remove()
  }
  dialog.addEventListener('close', () => dialog.remove()) // Escape or the system back gesture
  document.body.append(dialog)
  dialog.showModal()
  return { body, close }
}

let toastTimer = 0
export function toast(message: string): void {
  let el = document.querySelector<HTMLElement>('.toast')
  if (!el) {
    el = h('div', { class: 'toast', role: 'status' })
    document.querySelector('#app')!.append(el)
  }
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 3200)
}
