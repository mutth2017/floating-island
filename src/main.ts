import './style.css'
import { Game } from './app/game'
import { features } from './config/features'
import { createRepo, persistStorage } from './storage/repo'
import { startApp } from './ui/App'
import { setStorageSafe } from './ui/backup'
import { setupPwa } from './ui/pwa'

const root = document.querySelector<HTMLDivElement>('#app')!

async function boot(): Promise<void> {
  const repo = await createRepo(undefined, features.phase2)
  const phase2 = features.phase2 ? (await import('./ui/phase2')).phase2Ui : null
  await startApp(root, new Game(repo, undefined, features.phase2), phase2)
  void persistStorage().then(setStorageSafe)
  setupPwa(root)
}

boot().catch(error => {
  console.error(error)
  const message = document.createElement('p')
  message.className = 'boot-error'
  message.textContent = 'เปิดเกมไม่สำเร็จ ลองปิดแท็บอื่นของเกมแล้วเปิดใหม่อีกครั้งนะครับ'
  root.replaceChildren(message)
})
