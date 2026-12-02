import { readEnv } from './env.js'
import { baseHeaders } from './handleWaqi.js'

/** Reports configuration flags only. Never returns secret values. */
export function handleHealth(_request, deps = {}) {
  const env = readEnv(deps.env)
  return {
    status: 200,
    headers: baseHeaders(env),
    body: { ok: true, waqiConfigured: Boolean(env.waqiToken), aiEnabled: env.aiEnabled },
  }
}
