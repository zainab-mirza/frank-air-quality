// Server-side environment reader. Only code under api/ reads secrets.
// `source` is injected (process.env in production, loaded .env.local in dev, a plain object in tests).
export function readEnv(source = {}) {
  const get = (name) => {
    const value = source[name]
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
  }
  const positiveInt = (name) => {
    const raw = get(name)
    return raw !== undefined && /^\d{1,9}$/.test(raw) && Number(raw) > 0 ? Number(raw) : undefined
  }
  const aiEnabled = get('AI_ENABLED') === 'true'
  const llmApiKey = get('GEMINI_API_KEY')
  const llmModel = get('LLM_MODEL')
  return {
    waqiToken: get('WAQI_TOKEN'),
    allowedOrigin: get('ALLOWED_ORIGIN'),
    aiEnabled,
    llmApiKey,
    llmModel,
    // True only when the kill switch is on and both the key and the model name are set.
    aiConfigured: aiEnabled && Boolean(llmApiKey) && Boolean(llmModel),
    aiTimeoutMs: positiveInt('AI_TIMEOUT_MS'),
    aiDailyCap: positiveInt('AI_DAILY_CAP'),
  }
}
