// Adapts a pure handler to a Node (req, res) pair. Used by Vercel functions and the Vite dev proxy.

// Reads the raw request body as text, capped at maxBytes. Returns { body, bodyTooLarge }.
// Vercel may already have parsed the body (req.body); a stream is read otherwise.
async function readBody(req, maxBytes) {
  const declared = Number(req.headers?.['content-length'])
  if (Number.isFinite(declared) && declared > maxBytes) return { body: undefined, bodyTooLarge: true }
  if (typeof req.body === 'string') return { body: req.body, bodyTooLarge: req.body.length > maxBytes }
  if (req.body instanceof Uint8Array) return { body: Buffer.from(req.body).toString('utf8'), bodyTooLarge: req.body.length > maxBytes }
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object') {
    const text = JSON.stringify(req.body)
    return { body: text, bodyTooLarge: Buffer.byteLength(text) > maxBytes }
  }
  const chunks = []
  let size = 0
  let bodyTooLarge = false
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) bodyTooLarge = true // keep draining, stop storing
    else chunks.push(chunk)
  }
  return { body: bodyTooLarge ? undefined : Buffer.concat(chunks).toString('utf8'), bodyTooLarge }
}

function clientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim() !== '') return forwarded.split(',')[0].trim()
  return req.socket?.remoteAddress
}

export function toNodeHandler(handler, getEnv = () => process.env, { maxBodyBytes } = {}) {
  return async function nodeHandler(req, res) {
    const query = {}
    const parsedUrl = new URL(req.url ?? '/', 'http://localhost')
    for (const key of new Set(parsedUrl.searchParams.keys())) {
      const values = parsedUrl.searchParams.getAll(key)
      // Repeated keys become an array, which the validator rejects.
      query[key] = values.length === 1 ? values[0] : values
    }
    const request = { method: req.method, query }
    if (maxBodyBytes !== undefined) {
      request.headers = req.headers
      request.ip = clientIp(req)
      if (req.method === 'POST') Object.assign(request, await readBody(req, maxBodyBytes))
    }
    const result = await handler(request, { env: getEnv(), log: (line) => console.warn(line) })
    res.statusCode = result.status
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value)
    res.end(result.body === null ? undefined : JSON.stringify(result.body))
  }
}
