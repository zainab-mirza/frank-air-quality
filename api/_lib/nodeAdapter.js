// Adapts a pure handler to a Node (req, res) pair. Used by Vercel functions and the Vite dev proxy.
export function toNodeHandler(handler, getEnv = () => process.env) {
  return async function nodeHandler(req, res) {
    const query = {}
    const parsedUrl = new URL(req.url ?? '/', 'http://localhost')
    for (const key of new Set(parsedUrl.searchParams.keys())) {
      const values = parsedUrl.searchParams.getAll(key)
      // Repeated keys become an array, which the validator rejects.
      query[key] = values.length === 1 ? values[0] : values
    }
    const result = await handler(
      { method: req.method, query },
      { env: getEnv(), log: (line) => console.warn(line) },
    )
    res.statusCode = result.status
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value)
    res.end(result.body === null ? undefined : JSON.stringify(result.body))
  }
}
