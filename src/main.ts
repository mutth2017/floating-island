import './style.css'
import { IslandScene } from './scene/IslandScene'
import { getGreeting } from './scene/greetings'

const app = document.querySelector<HTMLDivElement>('#app')!

// Canvas
const canvas = document.createElement('canvas')
canvas.id = 'island-canvas'
app.appendChild(canvas)

// Cat speech bubble
const bubble = document.createElement('div')
bubble.className = 'cat-bubble'
bubble.textContent = getGreeting(new Date(), 0)
app.appendChild(bubble)

// Scene
const scene = new IslandScene(canvas)

// Wire library tap → show a quick flash on the bubble (UI detail expanded in step 5)
scene.onLibraryTap = () => {
  bubble.textContent = 'ห้องสมุด — กดเพื่อเริ่มเควสต์!'
  bubble.classList.add('flash')
  setTimeout(() => bubble.classList.remove('flash'), 800)
}
