import { h } from './dom'
import { photoToDataUrl } from './photo'

export interface PhotoField {
  element: HTMLElement
  get(): string | null
}

/** Camera or gallery picker with a preview. `setBusy` runs while a photo is being shrunk. */
export function createPhotoField(
  label: string, alt: string, setBusy: (busy: boolean) => void, setError: (message: string) => void,
): PhotoField {
  let photo: string | null = null
  let photoJob = 0
  const preview = h('img', { class: 'photo-preview', alt, hidden: true })
  const onPhoto = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const job = ++photoJob
    setError('')
    setBusy(true)
    try {
      const url = await photoToDataUrl(file)
      if (job !== photoJob) return
      photo = url
      preview.src = url
      preview.hidden = false
    } catch (e) {
      console.error(e)
      setError('เปิดรูปนี้ไม่ได้ ลองถ่ายใหม่อีกครั้งนะครับ')
    } finally {
      input.value = ''
      if (job === photoJob) setBusy(false)
    }
  }
  const element = h('div', { class: 'photo-field' },
    h('label', { class: 'btn' }, label,
      h('input', { class: 'sr-only', type: 'file', accept: 'image/*', capture: 'environment', onchange: onPhoto })),
    h('label', { class: 'btn quiet' }, 'เลือกจากคลังรูป',
      h('input', { class: 'sr-only', type: 'file', accept: 'image/*', onchange: onPhoto })),
    preview,
  )
  return { element, get: () => photo }
}
