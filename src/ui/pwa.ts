import { registerSW } from 'virtual:pwa-register'
import { h } from './dom'

/** Offline support, plus a bar that offers new versions without forcing a reload. */
export function setupPwa(root: HTMLElement): void {
  const update = registerSW({
    onNeedRefresh() {
      root.querySelector('.update-bar')?.remove()
      const bar = h('div', { class: 'update-bar', role: 'status' },
        h('span', { class: 'grow' }, 'มีเวอร์ชันใหม่แล้ว'),
        h('button', { class: 'btn', type: 'button', onclick: () => void update(true) }, 'อัปเดต'),
        h('button', { class: 'btn quiet', type: 'button', onclick: () => bar.remove() }, 'ไว้ก่อน'))
      root.append(bar)
    },
    onRegisteredSW(_url, registration) {
      // An installed app can stay open for days, so look for updates whenever it comes back.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration?.update().catch(() => undefined)
      })
    },
  })
  void cacheFonts()
}

/**
 * On the very first visit the fonts load before the service worker exists, so it never sees them.
 * Ask for the Thai and Latin files once more so they are cached for offline use.
 */
async function cacheFonts(): Promise<void> {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  await navigator.serviceWorker.ready
  if (!navigator.serviceWorker.controller) {
    await new Promise(resolve =>
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
  }
  const sheet = document.querySelector<HTMLLinkElement>('link[href^="https://fonts.googleapis.com/"]')
  if (!sheet) return
  try {
    const css = await (await fetch(sheet.href)).text()
    const files = [...css.matchAll(/\/\* (?:thai|latin) \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[1]!)
    await Promise.allSettled(files.map(url => fetch(url)))
  } catch {
    // Offline before the fonts were ever cached: the system Thai font is used instead.
  }
}
