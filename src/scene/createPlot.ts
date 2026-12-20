import * as THREE from 'three'
import { bake } from './bake'
import { Kit } from './kit'

/** An empty plot: bare soil, four pegs and a sign with the name of what can be built here. */
export function createPlot(name: string): THREE.Group {
  const k = new Kit()
  k.tube(0xa9804f, 1.35, 1.45, 0.06, 0, 0, 0, 10)
  for (const x of [-0.95, 0.95]) for (const z of [-0.8, 0.8]) k.tube(0xf0e2c8, 0.05, 0.06, 0.35, x, 0, z, 5)
  for (const x of [-1.05, 1.05]) k.box(0x5c3317, 0.12, 1.3, 0.1, x, 0, -0.08)
  k.box(0x8a5a33, 3.1, 0.96, 0.1, 0, 0.72, 0)
  const group = new THREE.Group()
  group.add(bake(k.group), createSign(name))
  return group
}

function createSign(name: string): THREE.Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 112
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const draw = () => {
    const c = canvas.getContext('2d')!
    c.fillStyle = '#fff8ea'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.fillStyle = '#5c3317'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 72px Mitr, sans-serif'
    const width = c.measureText(name).width
    if (width > 360) c.font = `600 ${Math.floor(72 * 360 / width)}px Mitr, sans-serif`
    c.fillText(name, canvas.width / 2, canvas.height / 2 + 4)
    texture.needsUpdate = true
  }
  draw()
  // Draw again once the Thai font has arrived
  document.fonts.load('600 72px Mitr', name).then(draw).catch(() => {})
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 0.84), new THREE.MeshBasicMaterial({ map: texture }))
  sign.position.set(0, 1.2, 0.06)
  return sign
}
