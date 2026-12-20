// Lets Vite load the TypeScript simulation, so no extra package is needed.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/scripts/sim-phase2.ts')
} finally {
  await server.close()
}
