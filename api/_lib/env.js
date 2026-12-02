// Server-side environment reader. Only code under api/ reads secrets.
// `source` is injected (process.env in production, loaded .env.local in dev, a plain object in tests).
export function readEnv(source = {}) {
  const get = (name) => {
    const value = source[name]
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
  }
  return {
    waqiToken: get('WAQI_TOKEN'),
    allowedOrigin: get('ALLOWED_ORIGIN'),
    aiEnabled: get('AI_ENABLED') === 'true',
  }
}
