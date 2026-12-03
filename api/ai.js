import { handleAi } from './_lib/handleAi.js'
import { toNodeHandler } from './_lib/nodeAdapter.js'
import { AI_MAX_BODY_BYTES } from './_lib/validateAiRequest.js'

export default toNodeHandler(handleAi, undefined, { maxBodyBytes: AI_MAX_BODY_BYTES })
