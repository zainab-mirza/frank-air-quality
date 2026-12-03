import { loadEnv } from 'vite'
import { handleAi } from './api/_lib/handleAi.js'
import { handleHealth } from './api/_lib/handleHealth.js'
import { AI_MAX_BODY_BYTES } from './api/_lib/validateAiRequest.js'
import { handleWaqi } from './api/_lib/handleWaqi.js'
import { toNodeHandler } from './api/_lib/nodeAdapter.js'

// Dev-only middleware that runs the same api/_lib handlers. Secrets come from .env.local
// (server side only, never exposed to the client bundle).
export function devApiProxy() {
  let serverEnv = {}
  return {
    name: 'frank-dev-api-proxy',
    apply: 'serve',
    configResolved(config) {
      serverEnv = loadEnv(config.mode, config.envDir || process.cwd(), '')
    },
    configureServer(server) {
      const getEnv = () => serverEnv
      server.middlewares.use('/api/waqi', toNodeHandler(handleWaqi, getEnv))
      server.middlewares.use('/api/ai', toNodeHandler(handleAi, getEnv, { maxBodyBytes: AI_MAX_BODY_BYTES }))
      server.middlewares.use('/api/health', toNodeHandler(handleHealth, getEnv))
    },
  }
}
