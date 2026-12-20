// Draws the app icon (orange cat over a floating island) and writes every PNG size to public/.
// Run: npm run icons. Pure Node, no dependencies.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const SAMPLES = 4 // per axis, for smooth edges

const triangle = (ax, ay, bx, by, cx, cy) => (x, y) => {
  const side = (px, py, qx, qy) => (x - qx) * (py - qy) - (px - qx) * (y - qy)
  const a = side(ax, ay, bx, by), b = side(bx, by, cx, cy), c = side(cx, cy, ax, ay)
  return !((a < 0 || b < 0 || c < 0) && (a > 0 || b > 0 || c > 0))
}
const ellipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1

const ORANGE = [249, 115, 22], DARK_ORANGE = [194, 80, 12], INK = [43, 29, 18]

// Painted in order on a 0..1 canvas; later shapes cover earlier ones.
const SHAPES = [
  // Island
  [triangle(0.12, 0.76, 0.88, 0.76, 0.5, 1.04), [139, 94, 52]],
  [ellipse(0.5, 0.76, 0.4, 0.085), [104, 168, 50]],
  // Ears
  [triangle(0.22, 0.46, 0.25, 0.14, 0.47, 0.3), ORANGE],
  [triangle(0.78, 0.46, 0.75, 0.14, 0.53, 0.3), ORANGE],
  [triangle(0.27, 0.36, 0.285, 0.21, 0.39, 0.29), [253, 186, 140]],
  [triangle(0.73, 0.36, 0.715, 0.21, 0.61, 0.29), [253, 186, 140]],
  // Head
  [ellipse(0.5, 0.5, 0.31, 0.26), ORANGE],
  // Stripes
  [triangle(0.47, 0.24, 0.53, 0.24, 0.5, 0.35), DARK_ORANGE],
  [triangle(0.39, 0.255, 0.44, 0.245, 0.43, 0.33), DARK_ORANGE],
  [triangle(0.61, 0.255, 0.56, 0.245, 0.57, 0.33), DARK_ORANGE],
  // Muzzle, eyes, nose, mouth
  [ellipse(0.5, 0.6, 0.13, 0.095), [255, 237, 213]],
  [ellipse(0.375, 0.48, 0.04, 0.052), INK],
  [ellipse(0.625, 0.48, 0.04, 0.052), INK],
  [ellipse(0.388, 0.462, 0.013, 0.016), [255, 255, 255]],
  [ellipse(0.638, 0.462, 0.013, 0.016), [255, 255, 255]],
  [triangle(0.465, 0.555, 0.535, 0.555, 0.5, 0.592), [190, 70, 60]],
  [box(0.493, 0.585, 0.507, 0.622), INK],
]

function colorAt(x, y, scale) {
  // Scale artwork around the centre; the sky always fills the full square.
  const u = (x - 0.5) / scale + 0.5, v = (y - 0.5) / scale + 0.5
  let color = [135 + 60 * y, 200 + 28 * y, 234 + 10 * y]
  for (const [test, c] of SHAPES) if (test(u, v)) color = c
  return color
}

function render(size, scale) {
  const raw = Buffer.alloc((size * 3 + 1) * size) // each row starts with filter byte 0
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0]
      for (let s = 0; s < SAMPLES * SAMPLES; s++) {
        const c = colorAt(
          (px + ((s % SAMPLES) + 0.5) / SAMPLES) / size,
          (py + (Math.floor(s / SAMPLES) + 0.5) / SAMPLES) / size, scale)
        for (let i = 0; i < 3; i++) sum[i] += c[i]
      }
      for (let i = 0; i < 3; i++) {
        raw[py * (size * 3 + 1) + 1 + px * 3 + i] = Math.round(sum[i] / SAMPLES ** 2)
      }
    }
  }
  return raw
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc32 = buf => (buf.reduce((c, b) => crcTable[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(size, scale) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2, 0, 0, 0], 8) // 8-bit RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(render(size, scale), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const ICONS = [
  ['favicon-32.png', 32, 1],
  ['apple-touch-icon.png', 180, 0.94],
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  // Android may crop to the middle 80%, so the artwork is smaller.
  ['icon-maskable-192.png', 192, 0.74],
  ['icon-maskable-512.png', 512, 0.74],
]

mkdirSync('public', { recursive: true })
for (const [name, size, scale] of ICONS) {
  writeFileSync(`public/${name}`, png(size, scale))
  console.log(`public/${name}`)
}
