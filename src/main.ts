import './style.css'
import { Game } from './app/game'
import { createRepo, persistStorage } from './storage/repo'
import { startApp } from './ui/App'
import { setupPwa } from './ui/pwa'

const root = document.querySelector<HTMLDivElement>('#app')!

async function boot(): Promise<void> {
  const repo = await createRepo()
  await startApp(root, new Game(repo))
  void persistStorage()
  setupPwa(root)
}

boot().catch(error => {
  console.error(error)
  const message = document.createElement('p')
  message.className = 'boot-error'
  message.textContent = 'เปิดเกมไม่สำเร็จ ลองปิดแท็บอื่นของเกมแล้วเปิดใหม่อีกครั้งนะครับ'
  root.replaceChildren(message)
})
